export interface GovernanceStats {
  totalProposals: number;
  activeProposals: number;
  executedProposals: number;
  cancelledProposals: number;
  averageVoterTurnout: number; // 百分比
  averageVotingPeriod: number; // 天数
}

export interface VotingHistory {
  proposalId: string;
  title: string;
  forVotes: number;
  againstVotes: number;
  abstainVotes: number;
  quorum: number; // 百分比
  executed: boolean;
  endDate: Date;
}

export interface AssetTrend {
  date: Date;
  ethBalance: number;
  shareTokenSupply: number;
  treasuryValueUSD: number;
}

export interface MembershipGrowth {
  date: Date;
  totalMembers: number;
  newMembers: number;
  activeVoters: number;
}

export interface ChartDataPoint {
  x: string | number;
  y: number;
}

export interface ChartSeries {
  name: string;
  data: ChartDataPoint[];
  color?: string;
}

export interface DashboardData {
  governanceStats: GovernanceStats;
  recentVotingHistory: VotingHistory[];
  assetTrends: AssetTrend[];
  membershipGrowth: MembershipGrowth[];
  
  // 预处理的图表数据
  proposalStatusChart: ChartSeries[];
  voterTurnoutChart: ChartSeries[];
  assetTrendChart: ChartSeries[];
  memberGrowthChart: ChartSeries[];
}
