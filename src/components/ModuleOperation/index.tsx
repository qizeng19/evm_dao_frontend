'use client';

import { useState, useEffect } from 'react';
import { Card, Typography, Descriptions, Tag, Button, Tabs, Form, Input, Space, List, Avatar, Divider, message, Modal, Result, Flex, Tooltip, Select } from 'antd';
import { ArrowLeftOutlined, SettingOutlined, UserOutlined, CodeOutlined, CheckCircleOutlined, CloseCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { ModuleInfo, ModuleParameter, ModuleOperator, ModuleFunction, OperatorRole, OperatorRoleLabels, OperatorRoleColors, ModuleCallResult } from '@/types/module';
import { useModule } from '@/hooks/useModule';
import styles from './index.module.css';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;
const { confirm } = Modal;

interface ModuleOperationProps {
  moduleId: string;
}

export default function ModuleOperation({ moduleId }: ModuleOperationProps) {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { 
    getModuleDetails, 
    setModuleStatus, 
    addOperator, 
    removeOperator, 
    setModuleParameter,
    executeModuleFunction,
    getModuleFunctions
  } = useModule();
  
  const [module, setModule] = useState<ModuleInfo | null>(null);
  const [parameters, setParameters] = useState<ModuleParameter[]>([]);
  const [operators, setOperators] = useState<ModuleOperator[]>([]);
  const [functions, setFunctions] = useState<ModuleFunction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  
  const [paramForm] = Form.useForm();
  const [operatorForm] = Form.useForm();
  const [functionForm] = Form.useForm();
  
  const [editingParam, setEditingParam] = useState<string | null>(null);
  const [operatorModalVisible, setOperatorModalVisible] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [selectedFunction, setSelectedFunction] = useState<ModuleFunction | null>(null);
  const [callResult, setCallResult] = useState<ModuleCallResult | null>(null);
  const [resultModalVisible, setResultModalVisible] = useState(false);

  // 加载模块详情
  useEffect(() => {
    const fetchModuleDetails = async () => {
      try {
        setIsLoading(true);
        const details = await getModuleDetails(moduleId);
        setModule(details.module);
        setParameters(details.parameters);
        setOperators(details.operators);
        
        // 获取模块功能
        if (details.module) {
          const moduleFunctions = getModuleFunctions(details.module.name);
          setFunctions(moduleFunctions);
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching module details:', error);
        message.error('加载模块详情失败');
        setIsLoading(false);
        router.push('/modules');
      }
    };

    fetchModuleDetails();
  }, [moduleId, getModuleDetails, getModuleFunctions, router]);

  // 处理返回按钮
  const handleBack = () => {
    router.push('/modules');
  };

  // 处理模块状态切换
  const handleStatusChange = async (checked: boolean) => {
    if (!module) return;
    
    try {
      await setModuleStatus(module.id, checked);
      setModule({ ...module, status: checked });
      message.success(`模块${checked ? '启用' : '禁用'}成功`);
    } catch (error) {
      console.error('Error changing module status:', error);
      message.error('操作失败，请重试');
    }
  };

  // 处理参数编辑
  const startEditParam = (paramName: string) => {
    setEditingParam(paramName);
    const param = parameters.find(p => p.name === paramName);
    if (param) {
      paramForm.setFieldsValue({ value: param.value });
    }
  };

  // 保存参数
  const saveParam = async () => {
    if (!module || !editingParam) return;
    
    try {
      const values = await paramForm.validateFields();
      await setModuleParameter(module.id, editingParam, values.value);
      
      // 更新本地参数
      setParameters(parameters.map(param => 
        param.name === editingParam ? { ...param, value: values.value } : param
      ));
      
      setEditingParam(null);
      message.success('参数更新成功');
    } catch (error) {
      console.error('Error saving parameter:', error);
      message.error('参数更新失败，请重试');
    }
  };

  // 取消参数编辑
  const cancelEditParam = () => {
    setEditingParam(null);
    paramForm.resetFields();
  };

  // 打开添加操作者弹窗
  const showAddOperatorModal = () => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }
    
    setOperatorModalVisible(true);
  };

  // 处理添加操作者
  const handleAddOperator = async (values: { address: string; role: OperatorRole }) => {
    if (!module) return;
    
    try {
      setConfirmLoading(true);
      await addOperator(module.id, values.address, values.role);
      
      // 更新本地操作者列表
      const newOperator: ModuleOperator = {
        address: values.address,
        role: values.role,
        addedAt: new Date()
      };
      
      setOperators([...operators, newOperator]);
      setModule({
        ...module,
        operators: [...module.operators, values.address]
      });
      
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
  const showRemoveOperatorConfirm = (operatorAddress: string) => {
    if (!module) return;
    
    confirm({
      title: '确认移除操作者',
      icon: <ExclamationCircleOutlined />,
      content: `确定要移除操作者 ${operatorAddress.slice(0, 6)}...${operatorAddress.slice(-4)} 吗？`,
      onOk: async () => {
        try {
          await removeOperator(module.id, operatorAddress);
          
          // 更新本地操作者列表
          setOperators(operators.filter(op => op.address !== operatorAddress));
          setModule({
            ...module,
            operators: module.operators.filter(op => op !== operatorAddress)
          });
          
          message.success('操作者移除成功');
        } catch (error) {
          console.error('Error removing operator:', error);
          message.error('移除操作者失败，请重试');
        }
      }
    });
  };

  // 处理函数选择
  const handleFunctionChange = (functionName: string) => {
    const func = functions.find(f => f.name === functionName);
    if (func) {
      setSelectedFunction(func);
      functionForm.resetFields();
    }
  };

  // 执行模块功能
  const executeFunction = async () => {
    if (!module || !selectedFunction) return;
    
    try {
      const values = await functionForm.validateFields();
      
      // 构建参数数组
      const args = selectedFunction.inputs.map(input => values[input.name]);
      
      // 执行函数
      const result = await executeModuleFunction(module.id, selectedFunction.name, args);
      setCallResult(result);
      setResultModalVisible(true);
    } catch (error) {
      console.error('Error executing function:', error);
      message.error('执行失败，请重试');
    }
  };

  if (isLoading || !module) {
    return (
      <Card className={styles.moduleCard} loading={true}>
        <div style={{ height: '400px' }}></div>
      </Card>
    );
  }

  return (
    <>
      <Card
        className={styles.moduleCard}
        title={
          <Flex align="center" gap={12}>
            <Button 
              type="text" 
              icon={<ArrowLeftOutlined />} 
              onClick={handleBack}
            />
            <Title level={4} style={{ margin: 0 }}>模块详情</Title>
          </Flex>
        }
        extra={
          <Space>
            <Text>状态:</Text>
            <Button 
              type={module.status ? 'primary' : 'default'}
              onClick={() => handleStatusChange(!module.status)}
            >
              {module.status ? '已启用' : '已禁用'}
            </Button>
          </Space>
        }
      >
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane 
            tab={<span><SettingOutlined />基本信息</span>}
            key="info"
          >
            <Descriptions title="模块信息" bordered column={1}>
              <Descriptions.Item label="名称">{module.name}</Descriptions.Item>
              <Descriptions.Item label="描述">{module.description}</Descriptions.Item>
              <Descriptions.Item label="地址">
                <Text copyable={{ text: module.address }}>
                  {module.address}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {module.createdAt.toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={module.status ? 'green' : 'red'}>
                  {module.status ? '已启用' : '已禁用'}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
          </TabPane>
          
          <TabPane 
            tab={<span><SettingOutlined />参数配置</span>}
            key="parameters"
          >
            <List
              itemLayout="horizontal"
              dataSource={parameters}
              renderItem={param => (
                <List.Item
                  actions={[
                    editingParam === param.name ? (
                      <Space>
                        <Button type="primary" size="small" onClick={saveParam}>保存</Button>
                        <Button size="small" onClick={cancelEditParam}>取消</Button>
                      </Space>
                    ) : (
                      <Button size="small" onClick={() => startEditParam(param.name)}>编辑</Button>
                    )
                  ]}
                >
                  <List.Item.Meta
                    title={param.name}
                    description={param.description}
                  />
                  {editingParam === param.name ? (
                    <Form form={paramForm} layout="inline">
                      <Form.Item
                        name="value"
                        rules={[{ required: true, message: '请输入参数值' }]}
                      >
                        <Input style={{ width: 200 }} />
                      </Form.Item>
                    </Form>
                  ) : (
                    <div className={styles.paramValue}>
                      <Text code>{param.value}</Text>
                      <Text type="secondary">({param.type})</Text>
                    </div>
                  )}
                </List.Item>
              )}
            />
          </TabPane>
          
          <TabPane 
            tab={<span><UserOutlined />操作者管理</span>}
            key="operators"
          >
            <Flex justify="flex-end" style={{ marginBottom: 16 }}>
              <Button 
                type="primary" 
                icon={<UserOutlined />}
                onClick={showAddOperatorModal}
              >
                添加操作者
              </Button>
            </Flex>
            
            <List
              itemLayout="horizontal"
              dataSource={operators}
              renderItem={operator => (
                <List.Item
                  actions={[
                    <Button 
                      key="remove" 
                      danger 
                      size="small"
                      onClick={() => showRemoveOperatorConfirm(operator.address)}
                    >
                      移除
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    avatar={<Avatar icon={<UserOutlined />} />}
                    title={
                      <Flex align="center" gap={8}>
                        <Tooltip title={operator.address}>
                          <Text copyable={{ text: operator.address }}>
                            {`${operator.address.slice(0, 6)}...${operator.address.slice(-4)}`}
                          </Text>
                        </Tooltip>
                        <Tag color={OperatorRoleColors[operator.role]}>
                          {OperatorRoleLabels[operator.role]}
                        </Tag>
                      </Flex>
                    }
                    description={`添加时间: ${operator.addedAt.toLocaleString()}`}
                  />
                </List.Item>
              )}
            />
          </TabPane>
          
          <TabPane 
            tab={<span><CodeOutlined />功能调用</span>}
            key="functions"
          >
            <Form layout="vertical">
              <Form.Item
                label="选择功能"
                required
              >
                <Select
                  placeholder="选择要调用的功能"
                  style={{ width: '100%' }}
                  onChange={handleFunctionChange}
                >
                  {functions.map(func => (
                    <Select.Option key={func.name} value={func.name}>
                      {func.name} - {func.description}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Form>
            
            {selectedFunction && (
              <div className={styles.functionForm}>
                <Divider orientation="left">{selectedFunction.name}</Divider>
                <Paragraph>{selectedFunction.description}</Paragraph>
                
                <Form
                  form={functionForm}
                  layout="vertical"
                  onFinish={executeFunction}
                >
                  {selectedFunction.inputs.map((input, index) => (
                    <Form.Item
                      key={index}
                      label={
                        <Space>
                          <span>{input.name}</span>
                          <Text type="secondary">({input.type})</Text>
                        </Space>
                      }
                      name={input.name}
                      rules={[{ required: true, message: `请输入${input.name}` }]}
                      tooltip={input.description}
                    >
                      <Input placeholder={`输入${input.type}类型的值`} />
                    </Form.Item>
                  ))}
                  
                  <Form.Item>
                    <Button 
                      type="primary" 
                      htmlType="submit"
                      disabled={!module.status}
                    >
                      执行
                    </Button>
                    {!module.status && (
                      <Text type="danger" style={{ marginLeft: 12 }}>
                        模块当前已禁用，无法执行功能
                      </Text>
                    )}
                  </Form.Item>
                </Form>
              </div>
            )}
          </TabPane>
        </Tabs>
      </Card>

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
                <Select.Option key={role} value={role}>
                  <Tag color={OperatorRoleColors[role as OperatorRole]}>{label}</Tag>
                </Select.Option>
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

      <Modal
        title="执行结果"
        open={resultModalVisible}
        onCancel={() => setResultModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setResultModalVisible(false)}>
            关闭
          </Button>
        ]}
      >
        {callResult && (
          <Result
            status={callResult.success ? 'success' : 'error'}
            title={callResult.success ? '执行成功' : '执行失败'}
            subTitle={callResult.error || ''}
            extra={
              callResult.success && callResult.transactionHash && (
                <Button 
                  type="link" 
                  onClick={() => window.open(`https://etherscan.io/tx/${callResult.transactionHash}`, '_blank')}
                >
                  查看交易详情
                </Button>
              )
            }
          />
        )}
      </Modal>
    </>
  );
}
