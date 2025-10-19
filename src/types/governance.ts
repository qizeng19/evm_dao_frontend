export enum ProposalState {
  Pending = 0,
  Active = 1,
  Canceled = 2,
  Defeated = 3,
  Succeeded = 4,
  Queued = 5,
  Expired = 6,
  Executed = 7
}

export const ProposalStateLabels: Record<ProposalState, string> = {
  [ProposalState.Pending]: '等待中',
  [ProposalState.Active]: '进行中',
  [ProposalState.Canceled]: '已取消',
  [ProposalState.Defeated]: '已拒绝',
  [ProposalState.Succeeded]: '已通过',
  [ProposalState.Queued]: '已排队',
  [ProposalState.Expired]: '已过期',
  [ProposalState.Executed]: '已执行'
};

export const ProposalStateColors: Record<ProposalState, string> = {
  [ProposalState.Pending]: 'blue',
  [ProposalState.Active]: 'green',
  [ProposalState.Canceled]: 'red',
  [ProposalState.Defeated]: 'red',
  [ProposalState.Succeeded]: 'green',
  [ProposalState.Queued]: 'orange',
  [ProposalState.Expired]: 'gray',
  [ProposalState.Executed]: 'green'
};

export interface Proposal {
  id: string;
  title: string;
  description: string;
  proposer: string;
  status: ProposalState;
  startBlock: number;
  endBlock: number;
  forVotes: number;
  againstVotes: number;
  abstainVotes: number;
  createdAt?: Date;
  proposalId: bigint;
  statusLabel?: string;
  statusColor?: string;
  creationBlock?: number;
}

export interface Vote {
  voter: string;
  support: VoteType;
  weight: number;
  reason: string;
  timestamp: Date;
}

export enum VoteType {
  Against = 0,
  For = 1,
  Abstain = 2
}

export const VoteTypeLabels: Record<VoteType, string> = {
  [VoteType.Against]: '反对',
  [VoteType.For]: '赞成',
  [VoteType.Abstain]: '弃权'
};

export const VoteTypeColors: Record<VoteType, string> = {
  [VoteType.Against]: 'red',
  [VoteType.For]: 'green',
  [VoteType.Abstain]: 'gray'
};

export interface ProposalForm {
  targets: string[];
  values: number[];
  calldatas: string[];
  description: string;
}
