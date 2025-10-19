'use client';

import { useState } from 'react';
import { Card, Typography, Table, Tag, Button, Space, Modal, Form, Input, message, Tabs, Tooltip, Flex, Alert } from 'antd';
import { UserAddOutlined, UserDeleteOutlined, ExclamationCircleOutlined, KeyOutlined } from '@ant-design/icons';
import { useAccount } from 'wagmi';
import { RoleInfo, RoleType, RoleTypeLabels, RoleTypeColors, RoleTypeDescriptions } from '@/types/settings';
import { useSettings } from '@/hooks/useSettings';
import styles from './index.module.css';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;
const { confirm } = Modal;

export default function RoleManagement() {
  const { address, isConnected } = useAccount();
  const { roles, isLoading, grantRole, revokeRole } = useSettings();

  console.log("roles:", roles)
  const [addMemberModalVisible, setAddMemberModalVisible] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleType | null>(null);
  const [memberForm] = Form.useForm();
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(RoleType.PAUSER_ROLE);

  // 打开添加成员弹窗
  const showAddMemberModal = (roleType: RoleType) => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }

    setSelectedRole(roleType);
    setAddMemberModalVisible(true);
  };

  // 处理添加成员
  const handleAddMember = async (values: { address: string }) => {
    if (!selectedRole) return;

    try {
      setConfirmLoading(true);
      await grantRole(selectedRole, values.address);
      message.success('角色授予成功');
      setAddMemberModalVisible(false);
      memberForm.resetFields();
    } catch (error) {
      console.error('Error granting role:', error);
      message.error('角色授予失败，请重试');
    } finally {
      setConfirmLoading(false);
    }
  };

  // 处理移除成员
  const showRemoveMemberConfirm = (roleType: RoleType, memberAddress: string) => {
    confirm({
      title: '确认移除成员',
      icon: <ExclamationCircleOutlined />,
      content: `确定要移除 ${RoleTypeLabels[roleType]} 中的成员 ${memberAddress.slice(0, 6)}...${memberAddress.slice(-4)} 吗？`,
      onOk: async () => {
        try {
          await revokeRole(roleType, memberAddress);
          message.success('成员移除成功');
        } catch (error) {
          console.error('Error revoking role:', error);
          message.error('成员移除失败，请重试');
        }
      }
    });
  };

  // 获取角色信息
  const getRoleInfo = (roleType: RoleType): RoleInfo | undefined => {
    return roles.find(role => role.name === RoleTypeLabels[roleType]);
  };

  // 表格列定义
  const getColumns = (roleType: RoleType) => [
    {
      title: '成员地址',
      dataIndex: 'address',
      key: 'address',
      render: (text: string) => (
        <Tooltip title={text}>
          <Text copyable={{ text }} style={{ maxWidth: '200px' }} ellipsis>
            {`${text.slice(0, 6)}...${text.slice(-4)}`}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: { address: string }) => (
        <Button
          danger
          size="small"
          icon={<UserDeleteOutlined />}
          onClick={() => showRemoveMemberConfirm(roleType, record.address)}
        >
          移除
        </Button>
      ),
    },
  ];

  // 渲染角色管理面板
  const renderRolePanel = (roleType: RoleType) => {
    const roleInfo = getRoleInfo(roleType);
    const members = roleInfo?.members.map(address => ({ address })) || [];

    return (
      <div className={styles.rolePanel}>
        <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
          <div>
            <Flex align="center" gap={8}>
              <Title level={5} style={{ margin: 0 }}>
                {RoleTypeLabels[roleType]}
              </Title>
              <Tag color={RoleTypeColors[roleType]}>
                {members.length} 成员
              </Tag>
            </Flex>
            <Paragraph type="secondary" style={{ marginTop: 8 }}>
              {RoleTypeDescriptions[roleType]}
            </Paragraph>
          </div>

          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={() => showAddMemberModal(roleType)}
          >
            添加成员
          </Button>
        </Flex>

        <Table
          dataSource={members}
          columns={getColumns(roleType)}
          rowKey="address"
          pagination={false}
          locale={{ emptyText: '暂无成员' }}
        />
      </div>
    );
  };

  return (
    <Card
      className={styles.roleCard}
      title={<Title level={4}>权限管理</Title>}
    >
      <Alert
        message="权限说明"
        description={
          <Paragraph>
            <ul>
              <li><Text strong>PAUSER_ROLE</Text>：可以暂停合约功能，通常用于紧急情况</li>
              <li><Text strong>INVITER_ROLE</Text>：可以邀请新成员加入DAO</li>
              <li><Text strong>MINTER_ROLE</Text>：可以铸造新的Share代币</li>
              <li><Text strong>ADMIN_ROLE</Text>：拥有管理权限，可以授予或撤销其他角色</li>
              <li><Text strong>EXECUTOR_ROLE</Text>：可以执行已通过的提案</li>
              <li><Text strong>PROPOSER_ROLE</Text>：可以创建新的提案</li>
              <li><Text strong>TIMELOCK_ADMIN_ROLE</Text>：可以管理时间锁合约，控制提案执行</li>
            </ul>
          </Paragraph>
        }
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
      />

      <Tabs
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key as RoleType)}
        tabPosition="left"
        className={styles.roleTabs}
      >
        {Object.values(RoleType).map(roleType => (
          <TabPane
            tab={
              <Flex align="center" gap={8}>
                <KeyOutlined />
                <span>{RoleTypeLabels[roleType]}</span>
              </Flex>
            }
            key={roleType}
          >
            {renderRolePanel(roleType)}
          </TabPane>
        ))}
      </Tabs>

      <Modal
        title={`添加${selectedRole ? RoleTypeLabels[selectedRole] : ''}成员`}
        open={addMemberModalVisible}
        onCancel={() => {
          setAddMemberModalVisible(false);
          memberForm.resetFields();
        }}
        footer={null}
      >
        <Form
          form={memberForm}
          layout="vertical"
          onFinish={handleAddMember}
        >
          <Form.Item
            name="address"
            label="成员地址"
            rules={[
              { required: true, message: '请输入成员地址' },
              {
                pattern: /^0x[a-fA-F0-9]{40}$/,
                message: '请输入有效的以太坊地址'
              }
            ]}
          >
            <Input placeholder="输入以太坊地址 (0x...)" />
          </Form.Item>

          <Flex justify="space-between" gap={16}>
            <Button
              style={{ flex: 1 }}
              onClick={() => {
                setAddMemberModalVisible(false);
                memberForm.resetFields();
              }}
            >
              取消
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={confirmLoading}
              style={{ flex: 1 }}
            >
              添加
            </Button>
          </Flex>
        </Form>
      </Modal>
    </Card>
  );
}
