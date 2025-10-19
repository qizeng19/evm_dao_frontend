'use client';

import { useState } from 'react';
import { Card, Typography, Row, Col, Statistic, Table, Radio, Flex, Spin, Empty, Tooltip, Tag, Progress, Space } from 'antd';
import { PieChartOutlined, LineChartOutlined, BarChartOutlined, UserOutlined, DollarOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useAccount } from 'wagmi';
import { VotingHistory } from '@/types/dashboard';
import { useDashboard } from '@/hooks/useDashboard';
import dynamic from 'next/dynamic';
import styles from './index.module.css';

// 动态导入图表组件，避免SSR问题
const DynamicAreaChart = dynamic(() => import('./charts/AreaChart'), { ssr: false });
const DynamicPieChart = dynamic(() => import('./charts/PieChart'), { ssr: false });
const DynamicBarChart = dynamic(() => import('./charts/BarChart'), { ssr: false });
const DynamicLineChart = dynamic(() => import('./charts/LineChart'), { ssr: false });

const { Title, Text } = Typography;

export default function Dashboard() {
  const { address, isConnected } = useAccount();
  const { dashboardData, loading, timeRange, updateTimeRange } = useDashboard();
  
  // 处理时间范围变更
  const handleTimeRangeChange = (e: any) => {
    updateTimeRange(e.target.value);
  };

  // 投票历史表格列定义
  const votingHistoryColumns = [
    {
      title: '提案标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (text: string, record: VotingHistory) => (
        <Tooltip title={text}>
          <a href={`/proposals/${record.proposalId}`}>{text}</a>
        </Tooltip>
      ),
    },
    {
      title: '投票结果',
      key: 'result',
      width: 100,
      render: (_: any, record: VotingHistory) => {
        const total = record.forVotes + record.againstVotes + record.abstainVotes;
        const forPercentage = total > 0 ? Math.round((record.forVotes / total) * 100) : 0;
        const againstPercentage = total > 0 ? Math.round((record.againstVotes / total) * 100) : 0;
        
        return (
          <Tooltip 
            title={
              <>
                <div>赞成: {record.forVotes} ({forPercentage}%)</div>
                <div>反对: {record.againstVotes} ({againstPercentage}%)</div>
                <div>弃权: {record.abstainVotes}</div>
              </>
            }
          >
            <div className={styles.votesBar}>
              <div 
                className={styles.forVotes} 
                style={{ width: `${forPercentage}%` }} 
              />
              <div 
                className={styles.againstVotes} 
                style={{ width: `${againstPercentage}%` }} 
              />
              <div 
                className={styles.abstainVotes} 
                style={{ width: `${100 - forPercentage - againstPercentage}%` }} 
              />
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: '法定人数',
      dataIndex: 'quorum',
      key: 'quorum',
      width: 100,
      render: (quorum: number) => (
        <Progress 
          percent={quorum} 
          size="small" 
          status={quorum >= 4 ? 'success' : 'exception'} 
          format={(percent) => `${percent}%`}
        />
      ),
    },
    {
      title: '状态',
      dataIndex: 'executed',
      key: 'executed',
      width: 100,
      render: (executed: boolean) => (
        executed ? 
          <Tag color="green" icon={<CheckCircleOutlined />}>已执行</Tag> : 
          <Tag color="red" icon={<CloseCircleOutlined />}>未执行</Tag>
      ),
    },
    {
      title: '结束时间',
      dataIndex: 'endDate',
      key: 'endDate',
      width: 120,
      render: (date: Date) => date.toLocaleDateString(),
    }
  ];

  if (loading || !dashboardData) {
    return (
      <div className={styles.loadingContainer}>
        <Spin size="large" />
        <Text style={{ marginTop: 16 }}>加载数据中...</Text>
      </div>
    );
  }

  return (
    <Card
      className={styles.dashboardCard}
      title={<Title level={4}>DAO 数据看板</Title>}
      extra={
        <Radio.Group value={timeRange} onChange={handleTimeRangeChange}>
          <Radio.Button value="week">周</Radio.Button>
          <Radio.Button value="month">月</Radio.Button>
          <Radio.Button value="year">年</Radio.Button>
        </Radio.Group>
      }
    >
      {/* 统计卡片 */}
      <Row gutter={[24, 24]} className={styles.statsRow}>
        <Col xs={12} sm={8} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="总提案数"
              value={dashboardData.governanceStats.totalProposals}
              prefix={<BarChartOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="已执行提案"
              value={dashboardData.governanceStats.executedProposals}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="平均投票率"
              value={dashboardData.governanceStats.averageVoterTurnout}
              suffix="%"
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="金库价值"
              value={dashboardData.assetTrends[dashboardData.assetTrends.length - 1]?.treasuryValueUSD.toFixed(2)}
              prefix={<DollarOutlined />}
              suffix="USD"
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={[24, 24]} className={styles.chartsRow}>
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Flex align="center" gap={8}>
                <PieChartOutlined />
                <span>提案状态分布</span>
              </Flex>
            }
            className={styles.chartCard}
          >
            <DynamicPieChart 
              data={dashboardData.proposalStatusChart[0].data}
              height={300}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Flex align="center" gap={8}>
                <BarChartOutlined />
                <span>投票率趋势</span>
              </Flex>
            }
            className={styles.chartCard}
          >
            <DynamicBarChart 
              data={dashboardData.voterTurnoutChart[0].data}
              height={300}
              color="#1890ff"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Flex align="center" gap={8}>
                <LineChartOutlined />
                <span>资产变动趋势</span>
              </Flex>
            }
            className={styles.chartCard}
          >
            <DynamicAreaChart 
              series={dashboardData.assetTrendChart}
              height={300}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Flex align="center" gap={8}>
                <UserOutlined />
                <span>成员增长情况</span>
              </Flex>
            }
            className={styles.chartCard}
          >
            <DynamicLineChart 
              series={dashboardData.memberGrowthChart}
              height={300}
            />
          </Card>
        </Col>
      </Row>

      {/* 投票历史表格 */}
      <Card 
        title={
          <Flex align="center" gap={8}>
            <BarChartOutlined />
            <span>最近投票历史</span>
          </Flex>
        }
        className={styles.tableCard}
      >
        <Table 
          dataSource={dashboardData.recentVotingHistory} 
          columns={votingHistoryColumns} 
          rowKey="proposalId"
          pagination={false}
        />
      </Card>
    </Card>
  );
}
