'use client';

import { useState } from 'react';
import { Card, Typography, Table, Tag, Button, Space, Badge, Switch, Modal, Form, Input, Select, message, Tooltip, Flex } from 'antd';
import { PlusOutlined, SettingOutlined, UserAddOutlined, UserDeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { ModuleInfo, OperatorRole, OperatorRoleLabels, OperatorRoleColors } from '@/types/module';
import { useModule } from '@/hooks/useModule';
import styles from './index.module.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { confirm } = Modal;

export default function ModuleList() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { modules, isLoading, setModuleStatus, addOperator, removeOperator } = useModule();
  
  const [operatorModalVisible, setOperatorModalVisible] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [operatorForm] = Form.useForm();
  const [confirmLoading, setConfirmLoading] = useState(false);

  // 处理查看模块详情
  const handleViewModule = (id: string) => {
    router.push(`/modules/${id}`);
  };

  // 处理模块状态切换
  const handleStatusChange = async (checked: boolean, moduleId: string) => {
    try {
      await setModuleStatus(moduleId, checked);
      message.success(`模块${checked ? '启用' : '禁用'}成功`);
    } catch (error) {
      console.error('Error changing module status:', error);
      message.error('操作失败，请重试');
    }
  };

  // 打开添加操作者弹窗
  const showAddOperatorModal = (moduleId: string) => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }
    
    setSelectedModuleId(moduleId);
    setOperatorModalVisible(true);
  };

  // 处理添加操作者
  const handleAddOperator = async (values: { address: string; role: OperatorRole }) => {
    if (!selectedModuleId) return;
    
    try {
      setConfirmLoading(true);
      await addOperator(selectedModuleId, values.address, values.role);
      message.success('操作者添加成功');
      setOperatorModalVisible(false);
      operatorForm.resetFields();
    } catch (error) {
      console.error('Error adding operator:', error);
      message.error('添加操作者失败，请重试');
    } finally {
      setConfirmLoading(false);
    }
  };

  // 处理移除操作者
  const showRemoveOperatorConfirm = (moduleId: string, operatorAddress: string) => {
    confirm({
      title: '确认移除操作者',
      icon: <ExclamationCircleOutlined />,
      content: `确定要移除操作者 ${operatorAddress.slice(0, 6)}...${operatorAddress.slice(-4)} 吗？`,
      onOk: async () => {
        try {
          await removeOperator(moduleId, operatorAddress);
          message.success('操作者移除成功');
        } catch (error) {
          console.error('Error removing operator:', error);
          message.error('移除操作者失败，请重试');
        }
      }
    });
  };

  // 表格列定义
  const columns = [
    {
      title: '模块名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: ModuleInfo) => (
        <a onClick={() => handleViewModule(record.id)}>{text}</a>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: boolean, record: ModuleInfo) => (
        <Switch
          checked={status}
          onChange={(checked) => handleStatusChange(checked, record.id)}
          checkedChildren="启用"
          unCheckedChildren="禁用"
        />
      ),
    },
    {
      title: '操作者',
      dataIndex: 'operators',
      key: 'operators',
      render: (operators: string[]) => (
        <Space>
          <Badge count={operators.length} showZero color="#108ee9" />
          {operators.slice(0, 2).map((op, index) => (
            <Tooltip key={index} title={op}>
              <Tag color="blue">{`${op.slice(0, 6)}...${op.slice(-4)}`}</Tag>
            </Tooltip>
          ))}
          {operators.length > 2 && <Tag>+{operators.length - 2}</Tag>}
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: Date) => date.toLocaleDateString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: ModuleInfo) => (
        <Space size="small">
          <Button 
            type="primary" 
            size="small" 
            icon={<SettingOutlined />}
            onClick={() => handleViewModule(record.id)}
          >
            管理
          </Button>
          <Button 
            size="small" 
            icon={<UserAddOutlined />}
            onClick={() => showAddOperatorModal(record.id)}
          >
            添加操作者
          </Button>
        </Space>
      ),
    },
  ];

  // 展开行内容
  const expandedRowRender = (record: ModuleInfo) => {
    return (
      <div className={styles.expandedRow}>
        <Paragraph className={styles.expandedTitle}>操作者列表</Paragraph>
        <div className={styles.operatorsList}>
          {record.operators.map((op, index) => (
            <div key={index} className={styles.operatorItem}>
              <Flex justify="space-between" align="center">
                <Tooltip title={op}>
                  <Text copyable={{ text: op }} style={{ maxWidth: '200px' }} ellipsis>
                    {`${op.slice(0, 6)}...${op.slice(-4)}`}
                  </Text>
                </Tooltip>
                <Space>
                  <Tag color={index === 0 ? 'red' : 'green'}>
                    {index === 0 ? '管理员' : '执行者'}
                  </Tag>
                  <Button 
                    type="text" 
                    danger 
                    icon={<UserDeleteOutlined />} 
                    size="small"
                    onClick={() => showRemoveOperatorConfirm(record.id, op)}
                  />
                </Space>
              </Flex>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card
      className={styles.moduleCard}
      title={<Title level={4}>DAO 模块管理</Title>}
    >
      <Table
        dataSource={modules}
        columns={columns}
        rowKey="id"
        loading={isLoading}
        pagination={{ pageSize: 5 }}
        expandable={{
          expandedRowRender,
          expandRowByClick: false,
        }}
      />

      <Modal
        title="添加模块操作者"
        open={operatorModalVisible}
        onCancel={() => {
          setOperatorModalVisible(false);
          operatorForm.resetFields();
        }}
        footer={null}
      >
        <Form
          form={operatorForm}
          layout="vertical"
          onFinish={handleAddOperator}
        >
          <Form.Item
            name="address"
            label="操作者地址"
            rules={[
              { required: true, message: '请输入操作者地址' },
              { 
                pattern: /^0x[a-fA-F0-9]{40}$/, 
                message: '请输入有效的以太坊地址' 
              }
            ]}
          >
            <Input placeholder="输入以太坊地址 (0x...)" />
          </Form.Item>
          
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
            initialValue={OperatorRole.Executor}
          >
            <Select>
              {Object.entries(OperatorRoleLabels).map(([role, label]) => (
                <Option key={role} value={role}>
                  <Tag color={OperatorRoleColors[role as OperatorRole]}>{label}</Tag>
                </Option>
              ))}
            </Select>
          </Form.Item>
          
          <Flex justify="space-between" gap={16}>
            <Button 
              style={{ flex: 1 }}
              onClick={() => {
                setOperatorModalVisible(false);
                operatorForm.resetFields();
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
