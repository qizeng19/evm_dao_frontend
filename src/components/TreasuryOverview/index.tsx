'use client';

import { useState } from 'react';
import { Card, Typography, Table, Tag, Statistic, Row, Col, Divider, Flex, Progress, Tooltip, Button, Tabs } from 'antd';
import { PieChartOutlined, AreaChartOutlined, TransactionOutlined, DollarOutlined } from '@ant-design/icons';
import { AssetBalance, Transaction, TransactionType, TransactionStatus, ShareDistribution } from '@/types/treasury';
import { useTreasury } from '@/hooks/useTreasury';
import styles from './index.module.css';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

export default function TreasuryOverview() {
  const { assets, shareDistribution, transactions, isLoading } = useTreasury();
  const [activeTab, setActiveTab] = useState('assets');

  console.log("assets,",assets)
  // 计算总资产价值
  const totalAssetValue = assets.reduce((total, asset) => total + asset.value, 0);

  // 资产表格列定义
  const assetColumns = [
    {
      title: '代币',
      dataIndex: 'symbol',
      key: 'symbol',
      render: (text: string, record: AssetBalance) => (
        <Flex align="center" gap={8}>
          {record.logo && <img src={record.logo} alt={text} width={24} height={24} />}
          <Text strong>{text}</Text>
        </Flex>
      ),
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      render: (text: string, record: AssetBalance) => (
        <Text>{text} {record.symbol}</Text>
      ),
    },
    {
      title: '总供应量',
      dataIndex: 'totalSupply',
      key: 'totalSupply',
      render: (text: string, record: AssetBalance) => (
        record.totalSupply ? <Text>{record.totalSupply} {record.symbol}</Text> : <Text>-</Text>
      ),
    },
    {
      title: '价值 (USD)',
      dataIndex: 'value',
      key: 'value',
      render: (value: number) => (
        <Text>${value.toLocaleString()}</Text>
      ),
      sorter: (a: AssetBalance, b: AssetBalance) => a.value - b.value,
      defaultSortOrder: 'descend',
    },
    {
      title: '占比',
      key: 'percentage',
      render: (_: any, record: AssetBalance) => {
        const percentage = totalAssetValue > 0 ? (record.value / totalAssetValue) * 100 : 0;
        return (
          <Tooltip title={`${percentage.toFixed(2)}%`}>
            <Progress percent={percentage} size="small" showInfo={false} />
          </Tooltip>
        );
      },
    },
  ];

  // 交易表格列定义
  const transactionColumns = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: TransactionType) => {
        const typeConfig = {
          [TransactionType.Deposit]: { color: 'green', text: '存入' },
          [TransactionType.Withdrawal]: { color: 'red', text: '提取' },
          [TransactionType.Investment]: { color: 'blue', text: '投资' },
          [TransactionType.Transfer]: { color: 'purple', text: '转账' },
          [TransactionType.Proposal]: { color: 'orange', text: '提案' },
        };
        
        return <Tag color={typeConfig[type].color}>{typeConfig[type].text}</Tag>;
      },
      filters: [
        { text: '存入', value: TransactionType.Deposit },
        { text: '提取', value: TransactionType.Withdrawal },
        { text: '投资', value: TransactionType.Investment },
        { text: '转账', value: TransactionType.Transfer },
        { text: '提案', value: TransactionType.Proposal },
      ],
      onFilter: (value: string, record: Transaction) => record.type === value,
    },
    {
      title: '金额',
      key: 'amount',
      render: (_, record: Transaction) => (
        <Text>{record.amount} {record.token}</Text>
      ),
    },
    {
      title: '发送方',
      dataIndex: 'from',
      key: 'from',
      render: (text: string) => (
        <Tooltip title={text}>
          <Text copyable={{ text }} style={{ maxWidth: '120px' }} ellipsis>
            {`${text.slice(0, 6)}...${text.slice(-4)}`}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: '接收方',
      dataIndex: 'to',
      key: 'to',
      render: (text: string) => (
        <Tooltip title={text}>
          <Text copyable={{ text }} style={{ maxWidth: '120px' }} ellipsis>
            {`${text.slice(0, 6)}...${text.slice(-4)}`}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: '时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (date: Date) => date.toLocaleString(),
      sorter: (a: Transaction, b: Transaction) => a.timestamp.getTime() - b.timestamp.getTime(),
      defaultSortOrder: 'descend',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: TransactionStatus) => {
        const statusConfig = {
          [TransactionStatus.Pending]: { color: 'processing', text: '处理中' },
          [TransactionStatus.Confirmed]: { color: 'success', text: '已确认' },
          [TransactionStatus.Failed]: { color: 'error', text: '失败' },
        };
        
        return <Tag color={statusConfig[status].color}>{statusConfig[status].text}</Tag>;
      },
      filters: [
        { text: '处理中', value: TransactionStatus.Pending },
        { text: '已确认', value: TransactionStatus.Confirmed },
        { text: '失败', value: TransactionStatus.Failed },
      ],
      onFilter: (value: string, record: Transaction) => record.status === value,
    },
    {
      title: '交易哈希',
      dataIndex: 'hash',
      key: 'hash',
      render: (hash: string) => (
        <Button 
          type="link" 
          size="small"
          onClick={() => window.open(`https://etherscan.io/tx/${hash}`, '_blank')}
        >
          查看
        </Button>
      ),
    },
  ];

  return (
    <Card
      className={styles.overviewCard}
      title={<Title level={4}>金库资产概览</Title>}
    >
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="总资产价值"
              value={totalAssetValue}
              precision={2}
              prefix="$"
              suffix="USD"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="ETH 余额"
              value={assets.find(a => a.symbol === 'ETH')?.balance || '0'}
              suffix="ETH"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="Share 代币总量"
              value={assets.find(a => a.symbol === 'SHARE')?.totalSupply || '0'}
              suffix="SHARE"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card className={styles.statCard}>
            <Statistic
              title="交易数量"
              value={transactions.length}
              prefix={<TransactionOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Divider orientation="left">Share 代币分配</Divider>
      
      <Row gutter={[24, 24]} className={styles.distributionRow}>
        <Col xs={24} md={8}>
          <div className={styles.pieChartPlaceholder}>
            <PieChartOutlined style={{ fontSize: 64, color: '#1890ff' }} />
          </div>
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <Text strong>总供应量: {shareDistribution.totalSupply || '0'} SHARE</Text>
          </div>
        </Col>
        <Col xs={24} md={16}>
          <Flex vertical gap={16}>
            <div>
              <Flex justify="space-between" align="center">
                <Text>成员分配</Text>
                <Flex align="center" gap={8}>
                  <Text>{shareDistribution.members}%</Text>
                  <Text strong>
                    {shareDistribution.membersAmount?.toLocaleString(undefined, { maximumFractionDigits: 2 }) || '0'} SHARE
                  </Text>
                </Flex>
              </Flex>
              <Progress 
                percent={shareDistribution.members} 
                status="active" 
                strokeColor="#1890ff" 
                showInfo={false}
              />
            </div>
            
            <div>
              <Flex justify="space-between" align="center">
                <Text>金库储备</Text>
                <Flex align="center" gap={8}>
                  <Text>{shareDistribution.treasury}%</Text>
                  <Text strong>
                    {shareDistribution.treasuryAmount?.toLocaleString(undefined, { maximumFractionDigits: 2 }) || '0'} SHARE
                  </Text>
                </Flex>
              </Flex>
              <Progress 
                percent={shareDistribution.treasury} 
                status="active" 
                strokeColor="#52c41a" 
                showInfo={false}
              />
            </div>
            
            <div>
              <Flex justify="space-between" align="center">
                <Text>投资者分配</Text>
                <Flex align="center" gap={8}>
                  <Text>{shareDistribution.investors}%</Text>
                  <Text strong>
                    {shareDistribution.investorsAmount?.toLocaleString(undefined, { maximumFractionDigits: 2 }) || '0'} SHARE
                  </Text>
                </Flex>
              </Flex>
              <Progress 
                percent={shareDistribution.investors} 
                status="active" 
                strokeColor="#fa8c16" 
                showInfo={false}
              />
            </div>
          </Flex>
        </Col>
      </Row>

      <Divider />

      <Tabs activeKey={activeTab} onChange={setActiveTab}>
        <TabPane 
          tab={<span><DollarOutlined />资产列表</span>}
          key="assets"
        >
          <Table 
            dataSource={assets} 
            columns={assetColumns} 
            rowKey="token"
            loading={isLoading}
            pagination={false}
          />
        </TabPane>
        <TabPane 
          tab={<span><TransactionOutlined />交易历史</span>}
          key="transactions"
        >
          <Table 
            dataSource={transactions} 
            columns={transactionColumns} 
            rowKey="id"
            loading={isLoading}
            pagination={{ pageSize: 5 }}
            scroll={{ x: 'max-content' }}
          />
        </TabPane>
      </Tabs>
    </Card>
  );
}
