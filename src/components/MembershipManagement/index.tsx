'use client';

import { useState, useEffect } from 'react';
import { Table, Card, Button, Input, Modal, Form, Typography, Tag, Spin, message, Flex } from 'antd';
import type { TableProps } from 'antd';
import { SearchOutlined, UserAddOutlined } from '@ant-design/icons';
import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { MembershipInfo } from '@/types/membership';
import styles from './index.module.css';
import { MEMBERSHIP_CONTRACT_ADDRESS, membershipAbi, SHARE_CONTRACT_ADDRESS, shareAbi } from '@/funcs/getAbiAndAdress';
import { readContract } from 'viem/actions';
import { publicClient, walletClient } from '@/funcs/client';
import { formatEther } from 'viem';

const { Title, Text } = Typography;


const INVITER_ROLE = '0x639cc15674e3ab889ef8ffacb1499d6c868345f7a98e2158a7d43d23a757f8e0'; // 从合约中获取

export default function MembershipManagement({ key }: { key: number }) {
  const { address, isConnected, chainId } = useAccount();
  const [members, setMembers] = useState<MembershipInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [delegateModalVisible, setDelegateModalVisible] = useState(false);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MembershipInfo | null>(null);
  const [form] = Form.useForm();
  const [inviteForm] = Form.useForm();
  const [hasInviterRole, setHasInviterRole] = useState(false);


  // 获取成员列表数据
  useEffect(() => {
    const fetchMembers = async () => {
      if (!isConnected) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // 1. 获取总供应量（总成员数）
        const totalSupply = await publicClient.readContract({
          address: MEMBERSHIP_CONTRACT_ADDRESS as `0x${string}`,
          abi: membershipAbi,
          functionName: 'totalSupply',
        }) as bigint;

        // 2. 获取每个 token 的所有者信息
        const members: MembershipInfo[] = [];
        for (let tokenId = 0; tokenId < totalSupply; tokenId++) {
          // 获取 token 所有者地址
          const memberAddress = await publicClient.readContract({
            address: MEMBERSHIP_CONTRACT_ADDRESS as `0x${string}`,
            abi: membershipAbi,
            functionName: 'ownerOf',
            args: [BigInt(tokenId)],
          }) as `0x${string}`;

          // 获取投票委托地址
          const delegateTo = await publicClient.readContract({
            address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareAbi,
            functionName: 'delegates',
            args: [memberAddress],
          }) as `0x${string}`;

          // 获取是否为投资者
          const isInvestor = await publicClient.readContract({
            address: MEMBERSHIP_CONTRACT_ADDRESS as `0x${string}`,
            abi: membershipAbi,
            functionName: 'isInvestor',
            args: [BigInt(tokenId)],
          }) as boolean;

          // 获取投票权（Share 代币余额）
          const votingPower = await publicClient.readContract({
            address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareAbi,
            functionName: 'balanceOf',
            args: [memberAddress],
          }) as bigint;

          // 获取加入时间（通过查询 Transfer 事件）

          // 这里 在加入的时候就应该存数据库 保存加入的时间
          const joinTime = '2023-10-01T00:00:00Z'; // 这里需要替换为实际的获取逻辑
          // const joinTime = await getJoinTime(tokenId);

          members.push({
            tokenId,
            memberAddress,
            votingPower: Number(formatEther(votingPower)),
            joinTime: new Date(joinTime),
            delegateTo,
            isInvestor
          });
        }

        setMembers(members);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching members:', error);
        setLoading(false);
      }
    };

    fetchMembers();
  }, [isConnected, key]);

  // 处理委托投票权
  const handleDelegate = async (values: { delegateTo: string }) => {
    try {
      if (!isConnected || !address) {
        message.error('请先连接钱包');
        return;
      }

      const client = await walletClient(address, chainId);

      // 先模拟交易，检查是否有错误
      const { request } = await publicClient.simulateContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'delegate',
        args: [values.delegateTo as `0x${string}`],
        account: address,
      });

      // 执行实际交易
      await client.writeContract(request);

      message.success('委托投票权成功');
      setDelegateModalVisible(false);
      form.resetFields();

      // 更新成员列表中的委托信息
      setMembers(prevMembers =>
        prevMembers.map(member =>
          member.memberAddress.toLowerCase() === address.toLowerCase()
            ? { ...member, delegateTo: values.delegateTo }
            : member
        )
      );
    } catch (error) {
      console.error('委托投票权失败:', error);
      message.error('委托投票权失败，请重试');
    }
  };

  // 处理邀请新成员
  const handleInvite = async (values: { newMemberAddress: string }) => {
    try {
      if (!hasInviterRole) {
        message.error('您没有邀请权限');
        return;
      }

      // 这里应该是实际调用合约更新白名单的逻辑
      // 由于涉及到Merkle树的生成，这部分通常需要后端支持
      message.success(`已将 ${values.newMemberAddress} 添加到白名单`);
      setInviteModalVisible(false);
      inviteForm.resetFields();
    } catch (error) {
      console.error('邀请新成员失败:', error);
      message.error('邀请新成员失败，请重试');
    }
  };

  // 表格列定义
  const columns: TableProps<MembershipInfo>['columns'] = [
    {
      title: 'Token ID',
      dataIndex: 'tokenId',
      key: 'tokenId',
      sorter: (a, b) => a.tokenId - b.tokenId,
    },
    {
      title: '成员地址',
      dataIndex: 'memberAddress',
      key: 'memberAddress',
      render: (text) => (
        <Text copyable={{ text }}>
          {`${text.slice(0, 6)}...${text.slice(-4)}`}
        </Text>
      ),
      filteredValue: searchText ? [searchText] : null,
      onFilter: (value, record) =>
        record.memberAddress.toLowerCase().includes((value as string).toLowerCase()),
    },
    {
      title: '投票权',
      dataIndex: 'votingPower',
      key: 'votingPower',
      sorter: (a, b) => a.votingPower - b.votingPower,
    },
    {
      title: '加入时间',
      dataIndex: 'joinTime',
      key: 'joinTime',
      render: (date) => date.toLocaleDateString(),
      sorter: (a, b) => a.joinTime.getTime() - b.joinTime.getTime(),
    },
    {
      title: '委托给',
      dataIndex: 'delegateTo',
      key: 'delegateTo',
      render: (text, record) => {
        if (text === '0x0000000000000000000000000000000000000000') {
          return <Tag color="green">未委托</Tag>;
        }
        return (
          <Text copyable={{ text }}>
            {`${text.slice(0, 6)}...${text.slice(-4)}`}
          </Text>
        );
      },
    },
    // {
    //   title: '操作',
    //   key: 'action',
    //   render: (_, record) => (
    //     record.memberAddress.toLowerCase() === address?.toLowerCase() ? (
    //       <Button
    //         type="primary"
    //         size="small"
    //         onClick={() => {
    //           setSelectedMember(record);
    //           setDelegateModalVisible(true);
    //         }}
    //       >
    //         委托投票权
    //       </Button>
    //     ) : null
    //   ),
    // },
  ];

  // 过滤后的成员列表
  const filteredMembers = searchText
    ? members.filter(member =>
      member.memberAddress.toLowerCase().includes(searchText.toLowerCase()) ||
      member.tokenId.toString().includes(searchText)
    )
    : members;

  return (
    <div className={styles.container}>
      <Card
        title={<Title level={4}>DAO 成员管理</Title>}
        extra={
          <Flex gap={8}>
            <Input
              placeholder="搜索成员地址或Token ID"
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 250 }}
            />
            {hasInviterRole && (
              <Button
                type="primary"
                icon={<UserAddOutlined />}
                onClick={() => setInviteModalVisible(true)}
              >
                邀请新成员
              </Button>
            )}
          </Flex>
        }
        className={styles.memberCard}
      >
        {loading ? (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <Spin size="large" tip="加载成员数据..." />
          </div>
        ) : (
          <Table
            dataSource={filteredMembers}
            columns={columns}
            rowKey="tokenId"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
          />
        )}
      </Card>

      {/* 委托投票权弹窗 */}
      <Modal
        title="委托投票权"
        open={delegateModalVisible}
        onCancel={() => {
          setDelegateModalVisible(false);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleDelegate}
          initialValues={{
            delegateTo: selectedMember?.delegateTo === '0x0000000000000000000000000000000000000000'
              ? ''
              : selectedMember?.delegateTo
          }}
        >
          <Form.Item
            name="delegateTo"
            label="委托地址"
            rules={[
              { required: true, message: '请输入委托地址' },
              {
                pattern: /^0x[a-fA-F0-9]{40}$/,
                message: '请输入有效的以太坊地址'
              }
            ]}
          >
            <Input placeholder="输入要委托的地址 (0x...)" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              确认委托
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 邀请新成员弹窗 */}
      <Modal
        title="邀请新成员"
        open={inviteModalVisible}
        onCancel={() => {
          setInviteModalVisible(false);
          inviteForm.resetFields();
        }}
        footer={null}
      >
        <Form
          form={inviteForm}
          layout="vertical"
          onFinish={handleInvite}
        >
          <Form.Item
            name="newMemberAddress"
            label="新成员地址"
            rules={[
              { required: true, message: '请输入新成员地址' },
              {
                pattern: /^0x[a-fA-F0-9]{40}$/,
                message: '请输入有效的以太坊地址'
              }
            ]}
          >
            <Input placeholder="输入新成员的以太坊地址 (0x...)" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              添加到白名单
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
