'use client';

import { useEffect, useState } from 'react';
import { Card, Typography, Form, InputNumber, Button, Space, Divider, Alert, Tooltip, Flex, Statistic, message } from 'antd';
import { QuestionCircleOutlined, SettingOutlined } from '@ant-design/icons';
import { useAccount } from 'wagmi';
import { formatEther } from 'viem';
import { useSettings } from '@/hooks/useSettings';
import styles from './index.module.css';

const { Title, Text, Paragraph } = Typography;

export default function GovernanceSettings() {
  const { address, isConnected } = useAccount();
  const { governanceSettings, isLoading, updateVotingDelay, updateVotingPeriod, updateQuorumNumerator, getShareSplit } = useSettings();
  const [shareSplit, setShareSplit] = useState<{
    members: number;
    investors: number;
    market: number;
    reserved: number;
  } | null>(null);
  const [votingDelayForm] = Form.useForm();
  const [votingPeriodForm] = Form.useForm();
  const [quorumForm] = Form.useForm();

  const [votingDelayLoading, setVotingDelayLoading] = useState(false);
  const [votingPeriodLoading, setVotingPeriodLoading] = useState(false);
  const [quorumLoading, setQuorumLoading] = useState(false);
  useEffect(() => {
    const fetchShareSplit = async () => {
      const data = await getShareSplit();

      setShareSplit(data);
    };

    fetchShareSplit();
  }, []);
  // 更新投票延迟
  const handleUpdateVotingDelay = async (values: { votingDelay: number }) => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }

    try {
      setVotingDelayLoading(true);
      await updateVotingDelay(values.votingDelay);
      message.success('投票延迟更新成功');
    } catch (error) {
      console.error('Error updating voting delay:', error);
      message.error('更新失败，请重试');
    } finally {
      setVotingDelayLoading(false);
    }
  };

  // 更新投票周期
  const handleUpdateVotingPeriod = async (values: { votingPeriod: number }) => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }

    try {
      setVotingPeriodLoading(true);
      await updateVotingPeriod(values.votingPeriod);
      message.success('投票周期更新成功');
    } catch (error) {
      console.error('Error updating voting period:', error);
      message.error('更新失败，请重试');
    } finally {
      setVotingPeriodLoading(false);
    }
  };

  // 更新法定人数
  const handleUpdateQuorum = async (values: { quorumNumerator: number }) => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }

    try {
      setQuorumLoading(true);
      await updateQuorumNumerator(values.quorumNumerator);
      message.success('法定人数更新成功');
    } catch (error) {
      console.error('Error updating quorum:', error);
      message.error('更新失败，请重试');
    } finally {
      setQuorumLoading(false);
    }
  };

  // 计算区块时间
  const calculateTime = (blocks: number) => {
    if (!blocks) return
    // 假设每个区块约13秒
    const seconds = Number(blocks) * (13);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `约 ${days} 天 ${hours} 小时`;
    } else if (hours > 0) {
      return `约 ${hours} 小时 ${minutes} 分钟`;
    } else {
      return `约 ${minutes} 分钟`;
    }
  };

  return (
    <Card
      className={styles.settingsCard}
      title={<Title level={4}>治理参数配置</Title>}
    >
      <Alert
        message="治理参数说明"
        description={
          <Paragraph>
            <ul>
              <li><Text strong>投票延迟</Text>：提案创建后到投票开始的区块数</li>
              <li><Text strong>投票周期</Text>：投票持续的区块数</li>
              <li><Text strong>提案阈值</Text>：创建提案所需的最小投票权（Share代币数量）</li>
              <li><Text strong>法定人数</Text>：提案通过所需的最小投票参与率百分比</li>
            </ul>
          </Paragraph>
        }
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
      />


      <Flex wrap="wrap" gap={24}>
        <Card className={styles.statCard} title="Share 分配">
          {shareSplit && (
            <Flex vertical gap={8}>
              <Flex justify="space-between">
                <Text>成员分配</Text>
                <Text>{shareSplit.members}%</Text>
              </Flex>
              <Flex justify="space-between">
                <Text>投资者分配</Text>
                <Text>{shareSplit.investors}%</Text>
              </Flex>
              <Flex justify="space-between">
                <Text>市场分配</Text>
                <Text>{shareSplit.market}%</Text>
              </Flex>
              <Flex justify="space-between">
                <Text>储备分配</Text>
                <Text>{shareSplit.reserved}%</Text>
              </Flex>
            </Flex>
          )}
        </Card>
      </Flex>
      <Flex wrap="wrap" gap={24}>
        <Card className={styles.statCard} title="当前投票延迟">
          <Statistic
            value={governanceSettings?.votingDelay}
            suffix="区块"
            precision={0}
          />
          <Text type="secondary">{calculateTime(governanceSettings?.votingDelay)}</Text>
        </Card>

        <Card className={styles.statCard} title="当前投票周期">
          <Statistic
            value={governanceSettings?.votingPeriod}
            suffix="区块"
            precision={0}
          />
          <Text type="secondary">{calculateTime(governanceSettings?.votingPeriod)}</Text>
        </Card>

        <Card className={styles.statCard} title="当前提案阈值">
          <Statistic
            value={parseFloat(formatEther(BigInt(governanceSettings?.proposalThreshold || 0)))}
            suffix="SHARE"
            precision={2}
          />
        </Card>

        <Card className={styles.statCard} title="当前法定人数">
          <Statistic
            value={governanceSettings?.quorumNumerator}
            suffix="%"
            precision={0}
          />
        </Card>
      </Flex>

      <Divider orientation="left">更新参数</Divider>

      <div className={styles.formContainer}>
        <Card title="投票延迟设置" className={styles.formCard}>
          <Paragraph className={styles.formDescription}>
            设置提案创建后到投票开始的区块数。较长的延迟可以让成员有更多时间了解提案。
          </Paragraph>

          <Form
            form={votingDelayForm}
            layout="vertical"
            onFinish={handleUpdateVotingDelay}
            initialValues={{ votingDelay: governanceSettings?.votingDelay }}
          >
            <Form.Item
              name="votingDelay"
              label={
                <Space>
                  <span>投票延迟（区块数）</span>
                  <Tooltip title="建议值：6400块（约1天）">
                    <QuestionCircleOutlined />
                  </Tooltip>
                </Space>
              }
              rules={[
                { required: true, message: '请输入投票延迟' },
                { type: 'number', min: 1, message: '投票延迟必须大于0' }
              ]}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={votingDelayLoading}
                icon={<SettingOutlined />}
              >
                更新投票延迟
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <Card title="投票周期设置" className={styles.formCard}>
          <Paragraph className={styles.formDescription}>
            设置投票持续的区块数。较长的周期可以让更多成员参与投票。
          </Paragraph>

          <Form
            form={votingPeriodForm}
            layout="vertical"
            onFinish={handleUpdateVotingPeriod}
            initialValues={{ votingPeriod: governanceSettings?.votingPeriod }}
          >
            <Form.Item
              name="votingPeriod"
              label={
                <Space>
                  <span>投票周期（区块数）</span>
                  <Tooltip title="建议值：40320块（约1周）">
                    <QuestionCircleOutlined />
                  </Tooltip>
                </Space>
              }
              rules={[
                { required: true, message: '请输入投票周期' },
                { type: 'number', min: 1, message: '投票周期必须大于0' }
              ]}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={votingPeriodLoading}
                icon={<SettingOutlined />}
              >
                更新投票周期
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <Card title="法定人数设置" className={styles.formCard}>
          <Paragraph className={styles.formDescription}>
            设置提案通过所需的最小投票参与率百分比。较高的法定人数可以确保提案有足够的社区支持。
          </Paragraph>

          <Form
            form={quorumForm}
            layout="vertical"
            onFinish={handleUpdateQuorum}
            initialValues={{ quorumNumerator: governanceSettings?.quorumNumerator }}
          >
            <Form.Item
              name="quorumNumerator"
              label={
                <Space>
                  <span>法定人数（%）</span>
                  <Tooltip title="建议值：4%">
                    <QuestionCircleOutlined />
                  </Tooltip>
                </Space>
              }
              rules={[
                { required: true, message: '请输入法定人数' },
                { type: 'number', min: 1, max: 100, message: '法定人数必须在1-100之间' }
              ]}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={quorumLoading}
                icon={<SettingOutlined />}
              >
                更新法定人数
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </div>
    </Card>
  );
}
