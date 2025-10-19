'use client';

import { useEffect, useState } from 'react';
import { Card, Typography, Form, Input, Button, Space, Divider, InputNumber, message, Flex, Alert } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAccount, useBlockNumber } from 'wagmi';
import { useGovernance } from '@/hooks/useGovernance';
import styles from './index.module.css';
import { TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { encodeFunctionData } from 'viem';

const { Title, Text, Paragraph } = Typography;

export default function ShareSplitProposal() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { createProposal, isLoading, getProposalThreshold, getVotingPower } = useGovernance();
  const [form] = Form.useForm();
  const [formError, setFormError] = useState<string | null>(null);
  const [proposalThreshold, setProposalThreshold] = useState<bigint>(BigInt(0));
  const { data: blockNumber } = useBlockNumber();


  useEffect(() => {
    async function fetchAsyncData() {
      const data = await getProposalThreshold()
      console.log("get blockNumber:", blockNumber)
      const VotingPower = await getVotingPower(address, blockNumber)

      console.log("get VotingPower:", VotingPower)
      console.log("get ProposalThreshold:", data)
      if (data) {
        setProposalThreshold(BigInt(data));
      } else {
        message.error('获取提案门槛失败');
      }
    }
    if (address && blockNumber) {
      fetchAsyncData()
    }
  }, [address, blockNumber])

  // 表单级别验证，只在提交时检查
  const validateForm = () => {
    const values = form.getFieldsValue(['members', 'investors', 'market', 'reserved']);

    // 检查是否所有字段都有值
    if (!values.members && values.members !== 0 ||
      !values.investors && values.investors !== 0 ||
      !values.market && values.market !== 0 ||
      !values.reserved && values.reserved !== 0) {
      setFormError('请填写所有比例字段');
      return false;
    }

    // 计算总和
    const total = values.members + values.investors + values.market + values.reserved;

    // 检查总和是否为100%
    if (Math.abs(total - 100) > 0.001) {
      setFormError(`所有比例之和必须等于100%，当前总和为${total.toFixed(2)}%`);
      return false;
    }

    setFormError(null);
    return true;
  };

  // 当表单字段变化时，清除错误信息
  const handleFieldChange = () => {
    if (formError) {
      setFormError(null);
    }
  };

  // 提交表单
  const handleSubmit = async (values: any) => {
    if (!isConnected || !address) {
      message.error('请先连接钱包');
      return;
    }

    // 进行表单级别验证
    if (!validateForm()) {
      return;
    }

    try {
      // 准备提案数据
      const { title, description, members, investors, market, reserved } = values;
      // 使用 viem 进行 ABI 编码
      const encodedData = encodeFunctionData({
        abi: treasuryAbi,
        functionName: 'updateShareSplit',
        args: [[
          members,
          investors,
          market,
          reserved
        ]]
      });
      // 创建提案
      await createProposal({
        title,
        description,
        proposalType: 'SHARE_SPLIT',
        targets: [TREASURY_CONTRACT_ADDRESS],
        values: ['0'], // 不发送ETH
        signatures: ['updateShareSplit((uint8,uint8,uint8,uint8))'],
        calldatas: [encodedData],
        // 特定提案数据
        shareSplitData: {
          members,
          investors,
          market,
          reserved
        }
      });

      message.success('提案创建成功！');
      router.push('/proposals');
    } catch (error: any) {
      console.error('创建提案失败:', error);
      message.error(`创建提案失败: ${error.message || '未知错误'}`);
    }
  };

  return (
    <Card className={styles.container}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => router.back()}
        style={{ marginBottom: 16 }}
      >
        返回
      </Button>

      <Title level={2}>创建Share分配比例提案</Title>
      <Paragraph>
        通过此提案可以修改DAO的Share代币分配比例。所有比例之和必须等于100%。
      </Paragraph>

      <Alert
        message="重要提示"
        description="修改Share分配比例将影响未来的代币分配，但不会改变已经分配的代币。此操作需要通过DAO投票才能执行。"
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
      />

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          members: 20,
          investors: 10,
          market: 30,
          reserved: 40,
        }}
      >
        <Form.Item
          name="title"
          label="提案标题"
          rules={[{ required: true, message: '请输入提案标题' }]}
        >
          <Input placeholder="例如：调整Share分配比例" />
        </Form.Item>

        <Form.Item
          name="description"
          label="提案描述"
          rules={[{ required: true, message: '请输入提案描述' }]}
        >
          <Input.TextArea
            rows={4}
            placeholder="请详细描述为什么需要调整Share分配比例，以及调整后的预期效果"
          />
        </Form.Item>

        <Divider orientation="left">分配比例设置</Divider>

        {formError && (
          <Alert
            message="验证错误"
            description={formError}
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <Flex gap="middle" wrap="wrap">
          <Form.Item
            name="members"
            label="成员比例 (%)"
            rules={[{ required: true, message: '请输入成员比例' }]}
            style={{ width: '45%', minWidth: '200px' }}
          >
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
              onChange={handleFieldChange}
            />
          </Form.Item>

          <Form.Item
            name="investors"
            label="投资者比例 (%)"
            rules={[{ required: true, message: '请输入投资者比例' }]}
            style={{ width: '45%', minWidth: '200px' }}
          >
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
              onChange={handleFieldChange}
            />
          </Form.Item>

          <Form.Item
            name="market"
            label="市场比例 (%)"
            rules={[{ required: true, message: '请输入市场比例' }]}
            style={{ width: '45%', minWidth: '200px' }}
          >
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
              onChange={handleFieldChange}
            />
          </Form.Item>

          <Form.Item
            name="reserved"
            label="保留比例 (%)"
            rules={[{ required: true, message: '请输入保留比例' }]}
            style={{ width: '45%', minWidth: '200px' }}
          >
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
              onChange={handleFieldChange}
            />
          </Form.Item>
        </Flex>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading}
            style={{ marginTop: 16 }}
          >
            创建提案
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
