export interface ModuleInfo {
  id: string;
  address: string;
  name: string;
  description: string;
  operators: string[];
  status: boolean;
  createdAt: Date;
}

export interface ModuleFunction {
  name: string;
  description: string;
  signature: string;
  inputs: ModuleFunctionInput[];
}

export interface ModuleFunctionInput {
  name: string;
  type: string;
  description?: string;
}

export interface ModuleParameter {
  name: string;
  description: string;
  value: string;
  type: string;
}

export interface ModuleOperator {
  address: string;
  role: OperatorRole;
  addedAt: Date;
}

export enum OperatorRole {
  Admin = 'admin',
  Executor = 'executor',
  Proposer = 'proposer'
}

export const OperatorRoleLabels: Record<OperatorRole, string> = {
  [OperatorRole.Admin]: '管理员',
  [OperatorRole.Executor]: '执行者',
  [OperatorRole.Proposer]: '提案者'
};

export const OperatorRoleColors: Record<OperatorRole, string> = {
  [OperatorRole.Admin]: 'red',
  [OperatorRole.Executor]: 'green',
  [OperatorRole.Proposer]: 'blue'
};

export interface ModuleCallResult {
  success: boolean;
  data?: any;
  error?: string;
  transactionHash?: string;
}
