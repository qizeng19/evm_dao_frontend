export enum NotificationType {
  ProposalCreated = 'proposal_created',
  VotingStarted = 'voting_started',
  VotingEnded = 'voting_ended',
  ProposalExecuted = 'proposal_executed',
  ProposalCancelled = 'proposal_cancelled',
  NewMember = 'new_member',
  AssetChange = 'asset_change',
  RoleGranted = 'role_granted',
  RoleRevoked = 'role_revoked'
}

export const NotificationTypeLabels: Record<NotificationType, string> = {
  [NotificationType.ProposalCreated]: '提案创建',
  [NotificationType.VotingStarted]: '投票开始',
  [NotificationType.VotingEnded]: '投票结束',
  [NotificationType.ProposalExecuted]: '提案执行',
  [NotificationType.ProposalCancelled]: '提案取消',
  [NotificationType.NewMember]: '新成员加入',
  [NotificationType.AssetChange]: '资产变动',
  [NotificationType.RoleGranted]: '角色授予',
  [NotificationType.RoleRevoked]: '角色撤销'
};

export const NotificationTypeIcons: Record<NotificationType, string> = {
  [NotificationType.ProposalCreated]: 'form',
  [NotificationType.VotingStarted]: 'play-circle',
  [NotificationType.VotingEnded]: 'pause-circle',
  [NotificationType.ProposalExecuted]: 'check-circle',
  [NotificationType.ProposalCancelled]: 'close-circle',
  [NotificationType.NewMember]: 'user-add',
  [NotificationType.AssetChange]: 'dollar',
  [NotificationType.RoleGranted]: 'key',
  [NotificationType.RoleRevoked]: 'stop'
};

export const NotificationTypeColors: Record<NotificationType, string> = {
  [NotificationType.ProposalCreated]: 'blue',
  [NotificationType.VotingStarted]: 'green',
  [NotificationType.VotingEnded]: 'orange',
  [NotificationType.ProposalExecuted]: 'green',
  [NotificationType.ProposalCancelled]: 'red',
  [NotificationType.NewMember]: 'cyan',
  [NotificationType.AssetChange]: 'gold',
  [NotificationType.RoleGranted]: 'purple',
  [NotificationType.RoleRevoked]: 'magenta'
};

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  link?: string;
  relatedId?: string;
}
