export interface MembershipInfo {
  tokenId: number;
  memberAddress: string;
  votingPower: number;
  joinTime: Date;
  delegateTo: string;
  isInvestor: boolean;
}

export interface NFTMembershipStatus {
  hasMembership: boolean;
  tokenId?: number;
  isInvestor?: boolean;
  tokenIds?: number[];
}

export interface ShareInfo {
  balance: string;
  delegatedVotes: string;
}
