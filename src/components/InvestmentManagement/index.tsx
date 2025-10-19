'use client';

import { useState } from 'react';
import { Card, Typography, Form, Input, Button, Select, Table, Tag, Divider, Alert, Row, Col, Flex, Statistic, Modal, message, Tooltip, Space } from 'antd';
import { DollarOutlined, SwapOutlined, InfoCircleOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { useAccount } from 'wagmi';
import { formatEther } from 'viem';
import { InvestmentInfo, InvestmentRecord } from '@/types/treasury';
import { useTreasury } from '@/hooks/useTreasury';
import styles from './index.module.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export default function InvestmentManagement() {
  const { address, isConnected } = useAccount();
  const { investmentInfo, investmentRecords, commonTokens, investETH, investERC20, isLoading } = useTreasury();
  
  const [form] = Form.useForm();
  const [investLoading, setInvestLoading] = useState(false);
  const [selectedToken, setSelectedToken] = useState('ETH');
  const [investModalVisible, setInvestModalVisible] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // 处理代币选择
  const handleTokenChange = (value: string) => {
    setSelectedToken(value);
    form.setFieldsValue({ amount: '' });
  };

  // 打开投资弹窗
  const showInvestModal = () => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }
    
    if (!investmentInfo.enableInvestment) {
      message.warning('当前投资功能已关闭');
      return;
    }
    
    setInvestModalVisible(true);
  };

  // 处理投资提交
  const handleInvest = async (values: { token: string; amount: string }) => {
    try {
      setConfirmLoading(true);
      
      if (values.token === 'ETH') {
        await investETH(values.amount);
      } else {
        await investERC20(values.token, values.amount);
      }
      
      message.success('投资成功');
      setInvestModalVisible(false);
      form.resetFields();
    } catch (error) {
      console.error('投资失败:', error);
      message.error('投资失败，请重试');
    } finally {
      setConfirmLoading(false);
    }
  };

  // 获取当前选择代币的最小投资额
  const getMinInvestAmount = () => {
    if (selectedToken === 'ETH') {
      return formatEther(BigInt(investmentInfo.minInvestAmount));
    }
    
    // 在实际应用中，应该从合约获取ERC20代币的最小投资额
    return '100'; // 占位符
  };

  // 获取当前选择代币的投资比例
  const getInvestRatio = () => {
    if (selectedToken === 'ETH') {
      return investmentInfo.shareRatio;
    }
    
    // 在实际应用中，应该从合约获取ERC20代币的投资比例
    return 2; // 占位符
  };

  // 计算投资可获得的Share数量
  const calculateShareAmount = (amount: string) => {
    if (!amount || isNaN(parseFloat(amount))) return '0';
    
    const ratio = getInvestRatio();
    return (parseFloat(amount) / ratio).toString();
  };

  // 投资记录表格列定义
  const recordColumns = [
    {
      title: '投资者',
      dataIndex: 'investor',
      key: 'investor',
      render: (text: string) => (
        <Tooltip title={text}>
          <Text copyable={{ text }} style={{ maxWidth: '120px' }} ellipsis>
            {`${text.slice(0, 6)}...${text.slice(-4)}`}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: '代币',
      dataIndex: 'token',
      key: 'token',
    },
    {
      title: '投资金额',
      key: 'amount',
      render: (_, record: InvestmentRecord) => (
        <Text>{record.amount} {record.token}</Text>
      ),
    },
    {
      title: '获得Share',
      dataIndex: 'sharesReceived',
      key: 'sharesReceived',
      render: (text: string) => (
        <Text>{text} SHARE</Text>
      ),
    },
    {
      title: '时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (date: Date) => date.toLocaleString(),
      sorter: (a: InvestmentRecord, b: InvestmentRecord) => a.timestamp.getTime() - b.timestamp.getTime(),
      defaultSortOrder: 'descend',
    },
    {
      title: '交易哈希',
      dataIndex: 'transactionHash',
      key: 'transactionHash',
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
      className={styles.investmentCard}
      title={<Title level={4}>投资管理</Title>}
      extra={
        <Button 
          type="primary" 
          icon={<DollarOutlined />}
          onClick={showInvestModal}
          disabled={!investmentInfo.enableInvestment}
        >
          投资获取Share
        </Button>
      }
    >
      {!investmentInfo.enableInvestment && (
        <Alert
          message="投资功能已关闭"
          description="当前DAO已关闭投资功能，请等待管理员开启。"
          type="warning"
          showIcon
          style={{ marginBottom: 24 }}
        />
      )}
      
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} md={8}>
          <Card className={styles.configCard}>
            <Statistic
              title={
                <Flex align="center" gap={4}>
                  <span>投资状态</span>
                  <Tooltip title="当前DAO是否开放投资">
                    <QuestionCircleOutlined />
                  </Tooltip>
                </Flex>
              }
              value={investmentInfo.enableInvestment ? '开放' : '关闭'}
              valueStyle={{ 
                color: investmentInfo.enableInvestment ? '#52c41a' : '#f5222d',
                fontSize: '18px'
              }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card className={styles.configCard}>
            <Statistic
              title={
                <Flex align="center" gap={4}>
                  <span>最小ETH投资额</span>
                  <Tooltip title="投资需要的最小ETH数量">
                    <QuestionCircleOutlined />
                  </Tooltip>
                </Flex>
              }
              value={formatEther(BigInt(investmentInfo.minInvestAmount))}
              suffix="ETH"
              valueStyle={{ fontSize: '18px' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card className={styles.configCard}>
            <Statistic
              title={
                <Flex align="center" gap={4}>
                  <span>ETH兑换比例</span>
                  <Tooltip title="每1 ETH可兑换的Share数量">
                    <QuestionCircleOutlined />
                  </Tooltip>
                </Flex>
              }
              value={`1:${investmentInfo.shareRatio}`}
              valueStyle={{ fontSize: '18px' }}
            />
          </Card>
        </Col>
      </Row>

      <Divider orientation="left">支持的代币</Divider>
      
      <div className={styles.tokensContainer}>
        <Tag color="green" className={styles.tokenTag}>ETH</Tag>
        {investmentInfo.supportedTokens.map((token, index) => {
          const tokenInfo = commonTokens.find(t => t.address.toLowerCase() === token.toLowerCase());
          return (
            <Tag key={index} color="blue" className={styles.tokenTag}>
              {tokenInfo?.symbol || `Token ${index + 1}`}
            </Tag>
          );
        })}
      </div>

      <Divider orientation="left">投资记录</Divider>
      
      <Table 
        dataSource={investmentRecords} 
        columns={recordColumns} 
        rowKey="id"
        loading={isLoading}
        pagination={{ pageSize: 5 }}
        scroll={{ x: 'max-content' }}
      />

      <Modal
        title="投资获取Share"
        open={investModalVisible}
        onCancel={() => setInvestModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleInvest}
          initialValues={{ token: 'ETH' }}
        >
          <Alert
            message="投资须知"
            description={
              <Paragraph>
                <ul>
                  <li>投资后将获得DAO的Share代币和会员NFT</li>
                  <li>Share代币可用于参与DAO的治理投票</li>
                  <li>会员NFT证明您是DAO的投资者成员</li>
                  <li>投资是不可逆的，请谨慎决定投资金额</li>
                </ul>
              </Paragraph>
            }
            type="info"
            showIcon
            style={{ marginBottom: 24 }}
          />
          
          <Form.Item
            name="token"
            label="选择代币"
            rules={[{ required: true, message: '请选择代币' }]}
          >
            <Select onChange={handleTokenChange}>
              <Option value="ETH">ETH</Option>
              {investmentInfo.supportedTokens.map((token, index) => {
                const tokenInfo = commonTokens.find(t => t.address.toLowerCase() === token.toLowerCase());
                return (
                  <Option key={index} value={token}>
                    {tokenInfo?.symbol || `Token ${index + 1}`}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
          
          <Form.Item
            name="amount"
            label={
              <Space>
                <span>投资金额</span>
                <Tooltip title={`最小投资额: ${getMinInvestAmount()} ${selectedToken}`}>
                  <InfoCircleOutlined />
                </Tooltip>
              </Space>
            }
            rules={[
              { required: true, message: '请输入投资金额' },
              { 
                validator: (_, value) => {
                  if (value && parseFloat(value) < parseFloat(getMinInvestAmount())) {
                    return Promise.reject(`投资金额不能小于 ${getMinInvestAmount()} ${selectedToken}`);
                  }
                  return Promise.resolve();
                }
              }
            ]}
          >
            <Input 
              placeholder={`输入${selectedToken}数量`}
              suffix={selectedToken}
              type="number"
              min={getMinInvestAmount()}
              step="0.01"
              onChange={(e) => {
                const shareAmount = calculateShareAmount(e.target.value);
                form.setFieldsValue({ shareAmount });
              }}
            />
          </Form.Item>
          
          <Form.Item
            name="shareAmount"
            label="预计获得Share"
          >
            <Input 
              placeholder="0"
              suffix="SHARE"
              disabled
            />
          </Form.Item>
          
          <Flex justify="space-between" gap={16}>
            <Button 
              style={{ flex: 1 }}
              onClick={() => setInvestModalVisible(false)}
            >
              取消
            </Button>
            <Button 
              type="primary" 
              htmlType="submit"
              loading={confirmLoading}
              style={{ flex: 1 }}
            >
              确认投资
            </Button>
          </Flex>
        </Form>
      </Modal>
    </Card>
  );
}
