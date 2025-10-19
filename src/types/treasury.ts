export interface AssetBalance {
  token: string;
  symbol: string;
  balance: string;
  value: number; // 以USD计价的价值
  totalSupply?: string; // 代币总供应量，主要用于Share代币
  logo?: string;
}

export interface ShareDistribution {
  members: number; // 百分比
  treasury: number; // 百分比
  investors: number; // 百分比
  totalSupply?: string; // 总供应量
  membersAmount?: number; // 成员分配数量
  treasuryAmount?: number; // 金库分配数量
  investorsAmount?: number; // 投资者分配数量
}

export interface Transaction {
  id: string;
  hash: string;
  type: TransactionType;
  from: string;
  to: string;
  token: string;
  amount: string;
  timestamp: Date;
  status: TransactionStatus;
}

export enum TransactionType {
  Deposit = 'deposit',
  Withdrawal = 'withdrawal',
  Investment = 'investment',
  Transfer = 'transfer',
  Proposal = 'proposal'
}

export enum TransactionStatus {
  Pending = 'pending',
  Confirmed = 'confirmed',
  Failed = 'failed'
}

export interface InvestmentInfo {
  enableInvestment: boolean;
  minInvestAmount: number; // 以wei为单位
  shareRatio: number; // 每1 ETH可获得的Share数量
  supportedTokens: string[];
}

export interface InvestmentRecord {
  id: string;
  investor: string;
  token: string;
  amount: string;
  sharesReceived: string;
  timestamp: Date;
  transactionHash: string;
}

export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logo?: string;
}
export interface InvestmentSettings {
  enableInvestment: boolean;
  investThresholdInETH: bigint;
  investRatioInETH: bigint;
  investInERC20: `0x${string}`[];
  investThresholdInERC20: bigint[];
  investRatioInERC20: bigint[];
}