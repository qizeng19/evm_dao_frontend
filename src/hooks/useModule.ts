'use client';

import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { useEffect, useState } from 'react';
import { 
  ModuleInfo, 
  ModuleFunction, 
  ModuleParameter, 
  ModuleOperator, 
  OperatorRole,
  ModuleCallResult
} from '@/types/module';

// 模块管理合约ABI
const moduleRegistryAbi = [
  {
    "inputs": [],
    "name": "getAllModules",
    "outputs": [{ "internalType": "address[]", "name": "", "type": "address[]" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "moduleAddress", "type": "address" }],
    "name": "getModuleInfo",
    "outputs": [
      { "internalType": "string", "name": "name", "type": "string" },
      { "internalType": "string", "name": "description", "type": "string" },
      { "internalType": "address[]", "name": "operators", "type": "address[]" },
      { "internalType": "bool", "name": "status", "type": "bool" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "address", "name": "moduleAddress", "type": "address" },
      { "internalType": "bool", "name": "status", "type": "bool" }
    ],
    "name": "setModuleStatus",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "address", "name": "moduleAddress", "type": "address" },
      { "internalType": "address", "name": "operator", "type": "address" },
      { "internalType": "uint8", "name": "role", "type": "uint8" }
    ],
    "name": "addOperator",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "address", "name": "moduleAddress", "type": "address" },
      { "internalType": "address", "name": "operator", "type": "address" }
    ],
    "name": "removeOperator",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

// 模块合约ABI
const moduleAbi = [
  {
    "inputs": [],
    "name": "name",
    "outputs": [{ "internalType": "string", "name": "", "type": "string" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "description",
    "outputs": [{ "internalType": "string", "name": "", "type": "string" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getOperators",
    "outputs": [{ "internalType": "address[]", "name": "", "type": "address[]" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "isActive",
    "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getParameters",
    "outputs": [
      { "internalType": "string[]", "name": "names", "type": "string[]" },
      { "internalType": "string[]", "name": "descriptions", "type": "string[]" },
      { "internalType": "string[]", "name": "values", "type": "string[]" },
      { "internalType": "string[]", "name": "types", "type": "string[]" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "name", "type": "string" },
      { "internalType": "string", "name": "value", "type": "string" }
    ],
    "name": "setParameter",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "functionName", "type": "string" }, { "internalType": "bytes", "name": "data", "type": "bytes" }],
    "name": "executeFunction",
    "outputs": [{ "internalType": "bytes", "name": "", "type": "bytes" }],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

// 合约地址应该从环境变量或配置中获取
const MODULE_REGISTRY_ADDRESS = '0x0000000000000000000000000000000000000000'; // 替换为实际地址

// 预定义的模块功能
const predefinedModuleFunctions: Record<string, ModuleFunction[]> = {
  'Payroll': [
    {
      name: 'addEmployee',
      description: '添加员工',
      signature: 'addEmployee(address,uint256)',
      inputs: [
        { name: 'employee', type: 'address', description: '员工地址' },
        { name: 'salary', type: 'uint256', description: '薪资金额 (wei)' }
      ]
    },
    {
      name: 'removeEmployee',
      description: '移除员工',
      signature: 'removeEmployee(address)',
      inputs: [
        { name: 'employee', type: 'address', description: '员工地址' }
      ]
    },
    {
      name: 'updateSalary',
      description: '更新薪资',
      signature: 'updateSalary(address,uint256)',
      inputs: [
        { name: 'employee', type: 'address', description: '员工地址' },
        { name: 'newSalary', type: 'uint256', description: '新薪资金额 (wei)' }
      ]
    },
    {
      name: 'paySalaries',
      description: '支付所有薪资',
      signature: 'paySalaries()',
      inputs: []
    }
  ],
  'Roadmap': [
    {
      name: 'addMilestone',
      description: '添加里程碑',
      signature: 'addMilestone(string,uint256)',
      inputs: [
        { name: 'description', type: 'string', description: '里程碑描述' },
        { name: 'deadline', type: 'uint256', description: '截止日期 (UNIX时间戳)' }
      ]
    },
    {
      name: 'completeMilestone',
      description: '完成里程碑',
      signature: 'completeMilestone(uint256)',
      inputs: [
        { name: 'milestoneId', type: 'uint256', description: '里程碑ID' }
      ]
    },
    {
      name: 'getMilestones',
      description: '获取所有里程碑',
      signature: 'getMilestones()',
      inputs: []
    }
  ],
  'Community': [
    {
      name: 'createEvent',
      description: '创建社区活动',
      signature: 'createEvent(string,uint256,uint256,uint256)',
      inputs: [
        { name: 'name', type: 'string', description: '活动名称' },
        { name: 'startTime', type: 'uint256', description: '开始时间 (UNIX时间戳)' },
        { name: 'endTime', type: 'uint256', description: '结束时间 (UNIX时间戳)' },
        { name: 'reward', type: 'uint256', description: '奖励金额 (wei)' }
      ]
    },
    {
      name: 'registerForEvent',
      description: '注册参加活动',
      signature: 'registerForEvent(uint256)',
      inputs: [
        { name: 'eventId', type: 'uint256', description: '活动ID' }
      ]
    },
    {
      name: 'distributeRewards',
      description: '分发活动奖励',
      signature: 'distributeRewards(uint256)',
      inputs: [
        { name: 'eventId', type: 'uint256', description: '活动ID' }
      ]
    }
  ],
  'Grants': [
    {
      name: 'createGrant',
      description: '创建资助项目',
      signature: 'createGrant(string,string,uint256)',
      inputs: [
        { name: 'name', type: 'string', description: '项目名称' },
        { name: 'description', type: 'string', description: '项目描述' },
        { name: 'amount', type: 'uint256', description: '资助金额 (wei)' }
      ]
    },
    {
      name: 'applyForGrant',
      description: '申请资助',
      signature: 'applyForGrant(uint256,string)',
      inputs: [
        { name: 'grantId', type: 'uint256', description: '资助ID' },
        { name: 'proposal', type: 'string', description: '申请提案' }
      ]
    },
    {
      name: 'approveApplication',
      description: '批准资助申请',
      signature: 'approveApplication(uint256,uint256)',
      inputs: [
        { name: 'grantId', type: 'uint256', description: '资助ID' },
        { name: 'applicationId', type: 'uint256', description: '申请ID' }
      ]
    }
  ]
};

export function useModule() {
  const { address, isConnected } = useAccount();
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [selectedModule, setSelectedModule] = useState<ModuleInfo | null>(null);
  const [moduleParameters, setModuleParameters] = useState<ModuleParameter[]>([]);
  const [moduleOperators, setModuleOperators] = useState<ModuleOperator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const { writeContractAsync } = useWriteContract();

  // 获取所有模块
  useEffect(() => {
    const fetchModules = async () => {
      try {
        setIsLoading(true);
        
        // 在实际应用中，应该从合约或API获取数据
        // 这里使用模拟数据
        const mockModules: ModuleInfo[] = [
          {
            id: '1',
            address: '0x1234567890123456789012345678901234567890',
            name: 'Payroll',
            description: '管理DAO成员的薪资发放',
            operators: [
              '0x1234567890123456789012345678901234567890',
              '0x2345678901234567890123456789012345678901'
            ],
            status: true,
            createdAt: new Date('2025-01-15')
          },
          {
            id: '2',
            address: '0x2345678901234567890123456789012345678901',
            name: 'Roadmap',
            description: '跟踪和管理DAO的开发路线图',
            operators: [
              '0x1234567890123456789012345678901234567890'
            ],
            status: true,
            createdAt: new Date('2025-02-10')
          },
          {
            id: '3',
            address: '0x3456789012345678901234567890123456789012',
            name: 'Community',
            description: '管理社区活动和奖励',
            operators: [
              '0x3456789012345678901234567890123456789012',
              '0x4567890123456789012345678901234567890123'
            ],
            status: false,
            createdAt: new Date('2025-03-05')
          },
          {
            id: '4',
            address: '0x4567890123456789012345678901234567890123',
            name: 'Grants',
            description: '管理DAO的资助项目',
            operators: [
              '0x1234567890123456789012345678901234567890',
              '0x5678901234567890123456789012345678901234'
            ],
            status: true,
            createdAt: new Date('2025-04-01')
          }
        ];
        
        setModules(mockModules);
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching modules:', error);
        setIsLoading(false);
      }
    };

    fetchModules();
  }, []);

  // 获取模块详情
  const getModuleDetails = async (moduleId: string) => {
    try {
      setIsLoading(true);
      
      // 查找模块
      const module = modules.find(m => m.id === moduleId);
      if (!module) {
        throw new Error('模块不存在');
      }
      
      setSelectedModule(module);
      
      // 模拟获取模块参数
      const mockParameters: ModuleParameter[] = [
        {
          name: 'paymentCycle',
          description: '薪资支付周期（天）',
          value: '30',
          type: 'uint256'
        },
        {
          name: 'bonusPercentage',
          description: '绩效奖金百分比',
          value: '10',
          type: 'uint256'
        },
        {
          name: 'paymentToken',
          description: '支付代币地址',
          value: '0x0000000000000000000000000000000000000000',
          type: 'address'
        }
      ];
      
      // 模拟获取模块操作者
      const mockOperators: ModuleOperator[] = module.operators.map((op, index) => ({
        address: op,
        role: index === 0 ? OperatorRole.Admin : OperatorRole.Executor,
        addedAt: new Date(Date.now() - Math.random() * 10000000000)
      }));
      
      setModuleParameters(mockParameters);
      setModuleOperators(mockOperators);
      setIsLoading(false);
      
      return { module, parameters: mockParameters, operators: mockOperators };
    } catch (error) {
      console.error(`Error fetching module details for ${moduleId}:`, error);
      setIsLoading(false);
      throw error;
    }
  };

  // 设置模块状态
  const setModuleStatus = async (moduleId: string, status: boolean) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }
      
      // 查找模块
      const module = modules.find(m => m.id === moduleId);
      if (!module) {
        throw new Error('模块不存在');
      }
      
      // 在实际应用中，应该调用合约
      // 这里模拟操作
      const updatedModules = modules.map(m => 
        m.id === moduleId ? { ...m, status } : m
      );
      
      setModules(updatedModules);
      
      if (selectedModule?.id === moduleId) {
        setSelectedModule({ ...selectedModule, status });
      }
      
      return true;
    } catch (error) {
      console.error('Error setting module status:', error);
      throw error;
    }
  };

  // 添加操作者
  const addOperator = async (moduleId: string, operatorAddress: string, role: OperatorRole) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }
      
      // 查找模块
      const module = modules.find(m => m.id === moduleId);
      if (!module) {
        throw new Error('模块不存在');
      }
      
      // 检查操作者是否已存在
      if (module.operators.includes(operatorAddress)) {
        throw new Error('操作者已存在');
      }
      
      // 在实际应用中，应该调用合约
      // 这里模拟操作
      const updatedModules = modules.map(m => {
        if (m.id === moduleId) {
          return {
            ...m,
            operators: [...m.operators, operatorAddress]
          };
        }
        return m;
      });
      
      setModules(updatedModules);
      
      const newOperator: ModuleOperator = {
        address: operatorAddress,
        role,
        addedAt: new Date()
      };
      
      setModuleOperators([...moduleOperators, newOperator]);
      
      if (selectedModule?.id === moduleId) {
        setSelectedModule({
          ...selectedModule,
          operators: [...selectedModule.operators, operatorAddress]
        });
      }
      
      return true;
    } catch (error) {
      console.error('Error adding operator:', error);
      throw error;
    }
  };

  // 移除操作者
  const removeOperator = async (moduleId: string, operatorAddress: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }
      
      // 查找模块
      const module = modules.find(m => m.id === moduleId);
      if (!module) {
        throw new Error('模块不存在');
      }
      
      // 检查操作者是否存在
      if (!module.operators.includes(operatorAddress)) {
        throw new Error('操作者不存在');
      }
      
      // 在实际应用中，应该调用合约
      // 这里模拟操作
      const updatedModules = modules.map(m => {
        if (m.id === moduleId) {
          return {
            ...m,
            operators: m.operators.filter(op => op !== operatorAddress)
          };
        }
        return m;
      });
      
      setModules(updatedModules);
      
      setModuleOperators(moduleOperators.filter(op => op.address !== operatorAddress));
      
      if (selectedModule?.id === moduleId) {
        setSelectedModule({
          ...selectedModule,
          operators: selectedModule.operators.filter(op => op !== operatorAddress)
        });
      }
      
      return true;
    } catch (error) {
      console.error('Error removing operator:', error);
      throw error;
    }
  };

  // 设置模块参数
  const setModuleParameter = async (moduleId: string, paramName: string, paramValue: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }
      
      // 查找模块
      const module = modules.find(m => m.id === moduleId);
      if (!module) {
        throw new Error('模块不存在');
      }
      
      // 在实际应用中，应该调用合约
      // 这里模拟操作
      const updatedParameters = moduleParameters.map(param => {
        if (param.name === paramName) {
          return { ...param, value: paramValue };
        }
        return param;
      });
      
      setModuleParameters(updatedParameters);
      
      return true;
    } catch (error) {
      console.error('Error setting module parameter:', error);
      throw error;
    }
  };

  // 执行模块功能
  const executeModuleFunction = async (
    moduleId: string, 
    functionName: string, 
    args: any[]
  ): Promise<ModuleCallResult> => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }
      
      // 查找模块
      const module = modules.find(m => m.id === moduleId);
      if (!module) {
        throw new Error('模块不存在');
      }
      
      // 检查模块状态
      if (!module.status) {
        throw new Error('模块当前已禁用');
      }
      
      // 在实际应用中，应该调用合约
      // 这里模拟操作
      console.log(`执行模块 ${module.name} 的功能 ${functionName}，参数:`, args);
      
      // 模拟交易哈希
      const txHash = `0x${Math.random().toString(16).substring(2)}`;
      
      return {
        success: true,
        data: { result: 'success' },
        transactionHash: txHash
      };
    } catch (error) {
      console.error('Error executing module function:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  };

  // 获取模块功能列表
  const getModuleFunctions = (moduleName: string): ModuleFunction[] => {
    return predefinedModuleFunctions[moduleName] || [];
  };

  return {
    modules,
    selectedModule,
    moduleParameters,
    moduleOperators,
    isLoading,
    getModuleDetails,
    setModuleStatus,
    addOperator,
    removeOperator,
    setModuleParameter,
    executeModuleFunction,
    getModuleFunctions
  };
}
