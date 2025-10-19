export interface GovernanceSettings {
  votingDelay: number;      // 区块数，提案创建后到投票开始的延迟
  votingPeriod: number;     // 区块数，投票持续的时间
  proposalThreshold: string; // 创建提案所需的最小投票权（以wei为单位）
  quorumNumerator: number;  // 法定人数百分比（0-100）
}

export interface RoleInfo {
  id: string;
  name: string;
  description: string;
  members: string[];
}

export enum RoleType {
  PAUSER_ROLE = 'PAUSER_ROLE',
  INVITER_ROLE = 'INVITER_ROLE',
  MINTER_ROLE = 'MINTER_ROLE',
  ADMIN_ROLE = 'ADMIN_ROLE',
  EXECUTOR_ROLE = 'EXECUTOR_ROLE',
  PROPOSER_ROLE = 'PROPOSER_ROLE',
  TIMELOCK_ADMIN_ROLE = 'TIMELOCK_ADMIN_ROLE'
}

export const RoleTypeLabels: Record<RoleType, string> = {
  [RoleType.PAUSER_ROLE]: '暂停角色',
  [RoleType.INVITER_ROLE]: '邀请角色',
  [RoleType.MINTER_ROLE]: '铸造角色',
  [RoleType.ADMIN_ROLE]: '管理员角色',
  [RoleType.EXECUTOR_ROLE]: '执行角色',
  [RoleType.PROPOSER_ROLE]: '提案角色',
  [RoleType.TIMELOCK_ADMIN_ROLE]: '时间锁管理角色'
};

export const RoleTypeColors: Record<RoleType, string> = {
  [RoleType.PAUSER_ROLE]: 'red',
  [RoleType.INVITER_ROLE]: 'blue',
  [RoleType.MINTER_ROLE]: 'green',
  [RoleType.ADMIN_ROLE]: 'purple',
  [RoleType.EXECUTOR_ROLE]: 'cyan',
  [RoleType.PROPOSER_ROLE]: 'orange',
  [RoleType.TIMELOCK_ADMIN_ROLE]: 'magenta'
};

export const RoleTypeDescriptions: Record<RoleType, string> = {
  [RoleType.PAUSER_ROLE]: '可以暂停合约功能，通常用于紧急情况',
  [RoleType.INVITER_ROLE]: '可以邀请新成员加入DAO',
  [RoleType.MINTER_ROLE]: '可以铸造新的Share代币',
  [RoleType.ADMIN_ROLE]: '拥有管理权限，可以授予或撤销其他角色',
  [RoleType.EXECUTOR_ROLE]: '可以执行已通过的提案',
  [RoleType.PROPOSER_ROLE]: '可以创建新的提案',
  [RoleType.TIMELOCK_ADMIN_ROLE]: '可以管理时间锁合约，控制提案执行'
};
