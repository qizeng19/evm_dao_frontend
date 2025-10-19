'use client';

import { useState, useEffect } from 'react';
import { Card, Typography, Descriptions, Tag, Button, Progress, Divider, Radio, Input, Space, List, Avatar, Flex, Modal, message, Tooltip } from 'antd';
import { ArrowLeftOutlined, ClockCircleOutlined, CheckCircleOutlined, StopOutlined, CloseCircleOutlined, PlayCircleOutlined, LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAccount, useBlockNumber } from 'wagmi';
import { Proposal as BaseProposal, ProposalState, ProposalStateLabels, ProposalStateColors, Vote, VoteType, VoteTypeLabels, VoteTypeColors } from '@/types/governance';
import { useGovernance } from '@/hooks/useGovernance';
import styles from './index.module.css';
import { useProposals } from '@/hooks/useProposals';
import { useSettings } from '@/hooks/useSettings';
import { RoleType } from '@/types/settings';
import { keccak256, toHex, stringToBytes } from 'viem';
import useTools from '@/hooks/useTools';

// Extend the Proposal type to include the properties we need
interface Proposal extends BaseProposal {
  targets?: string[];
  values?: number[];
  calldatas?: string[];
}

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface ProposalDetailProps {
  proposalId: string;
  onChainProposalId: string;
}

export default function ProposalDetail({ proposalId, onChainProposalId }: ProposalDetailProps) {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { data: currentBlock } = useBlockNumber({ watch: true });
  const { getProposal, getVotes, castVote, checkHasVoted } = useProposals();
  const { executeProposal, cancelProposal, queueProposal } = useGovernance();
  const { hasRole } = useTools();

  const [proposal, setProposal] = useState<Proposal | null>(null);

  console.log("proposal::", proposal)
  const [votes, setVotes] = useState<Vote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [voteLoading, setVoteLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [voteModalVisible, setVoteModalVisible] = useState(false);
  const [voteType, setVoteType] = useState<VoteType>(VoteType.For);
  const [voteReason, setVoteReason] = useState('');
  const [hasVoted, setHasVoted] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [hasExecutorRole, setHasExecutorRole] = useState(false);
  const [hasProposerRole, setHasProposerRole] = useState(false);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'execute' | 'queue' | 'cancel' | null>(null);


  // Check if user has voted and check for roles
  useEffect(() => {
    const checkUserStatus = async () => {
      if (address && proposalId) {
        // Check if user has voted
        const voted = await checkHasVoted(onChainProposalId, address);
        setHasVoted(voted as boolean);

        // Check if user has executor role
        const executorRoleStatus = await hasRole(RoleType.EXECUTOR_ROLE, address);
        setHasExecutorRole(executorRoleStatus);

        // Check if user has proposer role
        const proposerRoleStatus = await hasRole(RoleType.PROPOSER_ROLE, address);
        setHasProposerRole(proposerRoleStatus);
      }
    };

    checkUserStatus();
  }, [address, onChainProposalId, hasRole, checkHasVoted, proposalId]);

  // 加载提案详情和投票数据
  useEffect(() => {

    const fetchProposalData = async () => {
      try {
        setIsLoading(true);
        const proposalData = await getProposal(proposalId);
        console.log("proposalData", proposalData)
        if (proposalData) {
          setProposal(proposalData);

          // 获取投票列表
          const votesData = await getVotes(proposalId);
          setVotes(votesData);


        }
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching proposal data:', error);
        setIsLoading(false);
      }
    };

    fetchProposalData();
  }, []);

  // 计算提案的倒计时
  useEffect(() => {
    if (proposal && currentBlock) {
      if (proposal.status === ProposalState.Active) {
        const blocksLeft = proposal.endBlock - Number(currentBlock);
        if (blocksLeft > 0) {
          // 假设每个区块约13秒
          const secondsLeft = blocksLeft * 13;
          const days = Math.floor(secondsLeft / 86400);
          const hours = Math.floor((secondsLeft % 86400) / 3600);
          const minutes = Math.floor((secondsLeft % 3600) / 60);

          setTimeLeft(`${days}天 ${hours}小时 ${minutes}分钟`);
        } else {
          setTimeLeft('投票已结束');
        }
      } else if (proposal.status === ProposalState.Pending) {
        const blocksLeft = proposal.startBlock - Number(currentBlock);
        if (blocksLeft > 0) {
          const secondsLeft = blocksLeft * 13;
          const days = Math.floor(secondsLeft / 86400);
          const hours = Math.floor((secondsLeft % 86400) / 3600);
          const minutes = Math.floor((secondsLeft % 3600) / 60);

          setTimeLeft(`投票开始还有 ${days}天 ${hours}小时 ${minutes}分钟`);
        } else {
          setTimeLeft('投票即将开始');
        }
      } else if (proposal.status === ProposalState.Succeeded) {
        setTimeLeft('等待执行');
      } else if (proposal.status === ProposalState.Queued) {
        setTimeLeft('已排队等待执行');
      } else {
        setTimeLeft('');
      }
    }
  }, [proposal, currentBlock]);

  // 处理返回按钮
  const handleBack = () => {
    router.push('/proposals');
  };

  // 处理将提案排队
  const handleQueueProposal = async () => {
    if (!proposal || !isConnected || !address) {
      message.error('请先连接钱包');
      return;
    }

    if (!hasExecutorRole) {
      message.error('您没有执行提案的权限');
      return;
    }

    setConfirmAction('queue');
    setConfirmModalVisible(true);
  };

  // 处理执行提案
  const handleExecuteProposal = async () => {
    if (!proposal || !isConnected || !address) {
      message.error('请先连接钱包');
      return;
    }

    if (!hasExecutorRole) {
      message.error('您没有执行提案的权限');
      return;
    }

    setConfirmAction('execute');
    setConfirmModalVisible(true);
  };

  // 处理取消提案
  const handleCancelProposal = async () => {
    if (!proposal || !isConnected || !address) {
      message.error('请先连接钱包');
      return;
    }

    // 只有提案人或者有提案者角色的人可以取消提案
    if (proposal.proposer.toLowerCase() !== address.toLowerCase() && !hasProposerRole) {
      message.error('只有提案人或有提案权限的人可以取消提案');
      return;
    }

    setConfirmAction('cancel');
    setConfirmModalVisible(true);
  };

  // 确认执行、排队或取消提案
  const handleConfirmAction = async () => {
    if (!proposal || !confirmAction) return;

    try {
      setActionLoading(true);

      // 计算描述的哈希值
      const descriptionHash = keccak256(
        stringToBytes(proposal.description)
      );

      console.log("confirmAction:", confirmAction)
      if (confirmAction === 'execute') {
        // 执行提案
        await executeProposal(
          onChainProposalId,
          descriptionHash
        );
        message.success('提案已成功执行');
        // 更新提案状态
        setProposal(prev => prev ? { ...prev, status: ProposalState.Executed } : null);
      } else if (confirmAction === 'queue') {
        // 将提案排队
        await queueProposal(
          onChainProposalId,
          descriptionHash
        );
        message.success('提案已成功排队');
        // 更新提案状态
        setProposal(prev => prev ? { ...prev, status: ProposalState.Queued } : null);
      } else if (confirmAction === 'cancel') {
        // 取消提案
        await cancelProposal(
          onChainProposalId,
          proposal.targets || [],
          proposal.values || [],
          proposal.calldatas || [],
          descriptionHash
        );
        message.success('提案已成功取消');
        // 更新提案状态
        setProposal(prev => prev ? { ...prev, status: ProposalState.Canceled } : null);
      }

      setConfirmModalVisible(false);
      setActionLoading(false);
    } catch (error) {
      console.error(`Error ${confirmAction}ing proposal:`, error);
      message.error(`${confirmAction === 'execute' ? '执行' : confirmAction === 'queue' ? '排队' : '取消'}提案失败，请重试`);
      setActionLoading(false);
    }
  };

  // 打开投票弹窗
  const showVoteModal = () => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }

    if (hasVoted) {
      message.warning('您已经对此提案投过票了');
      return;
    }

    if (proposal?.status !== 'Active') {
      message.warning('此提案当前不在投票期');
      return;
    }

    setVoteModalVisible(true);
  };

  // 处理投票
  const handleVote = async () => {
    try {
      setVoteLoading(true);
      await castVote(onChainProposalId, voteType, voteReason);

      message.success('投票成功');
      setVoteModalVisible(false);
      setHasVoted(true);

      // 更新投票列表
      const newVote: Vote = {
        voter: address || '',
        support: voteType,
        weight: 1, // 这里应该是实际的投票权重
        reason: voteReason,
        timestamp: new Date()
      };

      setVotes(prev => [newVote, ...prev]);

      // 更新提案投票数据
      if (proposal) {
        const updatedProposal = { ...proposal };
        if (voteType === VoteType.For) {
          updatedProposal.forVotes += 1;
        } else if (voteType === VoteType.Against) {
          updatedProposal.againstVotes += 1;
        } else {
          updatedProposal.abstainVotes += 1;
        }
        setProposal(updatedProposal);
      }

      setVoteLoading(false);
    } catch (error) {
      console.error('Error casting vote:', error);
      message.error('投票失败，请重试');
      setVoteLoading(false);
    }
  };

  if (isLoading || !proposal) {
    return (
      <Card className={styles.detailCard} loading={true}>
        <div style={{ height: '400px' }}></div>
      </Card>
    );
  }

  // 计算投票百分比
  const totalVotes = proposal.forVotes + proposal.againstVotes + proposal.abstainVotes;
  const forPercentage = totalVotes > 0 ? Math.round((proposal.forVotes / totalVotes) * 100) : 0;
  const againstPercentage = totalVotes > 0 ? Math.round((proposal.againstVotes / totalVotes) * 100) : 0;
  const abstainPercentage = totalVotes > 0 ? Math.round((proposal.abstainVotes / totalVotes) * 100) : 0;



  console.log("hasVoted:", hasVoted, "status:", proposal.status, "value:", ProposalState.Active, "hasExecutorRole:", hasExecutorRole)
  return (
    <>
      <Card
        className={styles.detailCard}
        title={
          <Flex align="center" gap={12}>
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={handleBack}
            />
            <Title level={4} style={{ margin: 0 }}>提案详情</Title>
          </Flex>
        }
        extra={
          <Tag color={ProposalStateColors[proposal.status]} className={styles.statusTag}>
            {ProposalStateLabels[proposal.status]}
          </Tag>
        }
      >
        <Flex vertical gap={24}>
          <div>
            <Title level={3}>{proposal.title}</Title>
            <Flex align="center" gap={8}>
              <Text type="secondary">提案ID: {proposal.id}</Text>
              <Divider type="vertical" />
              <Text type="secondary">提案人: {`${proposal.proposer.slice(0, 6)}...${proposal.proposer.slice(-4)}`}</Text>
              <Divider type="vertical" />
              {/* <Text type="secondary">创建于: {proposal.createdAt?.toLocaleDateString()}</Text> */}
            </Flex>
          </div>

          {timeLeft && (
            <Flex align="center" gap={8} className={styles.timeLeft}>
              <ClockCircleOutlined />
              <Text>{timeLeft}</Text>
            </Flex>
          )}

          <Descriptions title="提案信息" bordered column={1}>
            <Descriptions.Item label="开始区块">
              {proposal.startBlock}
            </Descriptions.Item>
            <Descriptions.Item label="结束区块">
              {proposal.endBlock}
            </Descriptions.Item>
            <Descriptions.Item label="当前区块">
              {currentBlock ? Number(currentBlock) : '加载中...'}
            </Descriptions.Item>
          </Descriptions>

          <div>
            <Title level={5}>提案描述</Title>
            <Paragraph className={styles.description}>
              {proposal.description}
            </Paragraph>
          </div>

          <div>
            <Title level={5}>投票状态</Title>
            <Flex vertical gap={16}>
              <Flex align="center" justify="space-between">
                <Text>赞成</Text>
                <Text>{proposal.forVotes} 票 ({forPercentage}%)</Text>
              </Flex>
              <Progress
                percent={forPercentage}
                status="active"
                strokeColor="#52c41a"
                showInfo={false}
              />

              <Flex align="center" justify="space-between">
                <Text>反对</Text>
                <Text>{proposal.againstVotes} 票 ({againstPercentage}%)</Text>
              </Flex>
              <Progress
                percent={againstPercentage}
                status="active"
                strokeColor="#f5222d"
                showInfo={false}
              />

              <Flex align="center" justify="space-between">
                <Text>弃权</Text>
                <Text>{proposal.abstainVotes} 票 ({abstainPercentage}%)</Text>
              </Flex>
              <Progress
                percent={abstainPercentage}
                status="active"
                strokeColor="#bfbfbf"
                showInfo={false}
              />
            </Flex>
          </div>

          <Flex justify="center" gap={16}>
            <Button
              type="primary"
              size="large"
              onClick={showVoteModal}
              disabled={hasVoted || proposal.status !== 'Active'}
            >
              {hasVoted ? '已投票' : '投票'}
            </Button>

            {/* 当提案状态为已通过时显示排队按钮 */}
            {proposal.status === 'Succeeded' && hasExecutorRole && (
              <Button
                type="primary"
                size="large"
                onClick={handleQueueProposal}
                icon={<ClockCircleOutlined />}
              >
                排队
              </Button>
            )}

            {/* 当提案状态为已排队时显示执行按钮 */}
            {proposal.status === 'Queued' && hasExecutorRole && (
              <Button
                type="primary"
                size="large"
                onClick={handleExecuteProposal}
                icon={<PlayCircleOutlined />}
              >
                执行
              </Button>
            )}
          </Flex>

          <Divider />

          <div>
            <Title level={5}>投票记录</Title>
            <List
              itemLayout="horizontal"
              dataSource={votes}
              renderItem={(vote) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar>{vote.voter.slice(0, 2)}</Avatar>}
                    title={
                      <Flex align="center" gap={8}>
                        <Text copyable={{ text: vote.voter }}>
                          {`${vote.voter.slice(0, 6)}...${vote.voter.slice(-4)}`}
                        </Text>
                        <Tag color={VoteTypeColors[vote.support]}>
                          {VoteTypeLabels[vote.support]}
                        </Tag>
                      </Flex>
                    }
                    description={
                      <Flex vertical gap={4}>
                        <Text type="secondary">投票权重: {vote.weight}</Text>
                        {vote.reason && <Text>{vote.reason}</Text>}
                        <Text type="secondary">投票时间: {vote.timestamp.toLocaleString()}</Text>
                      </Flex>
                    }
                  />
                </List.Item>
              )}
            />
          </div>
        </Flex>
      </Card>

      <Modal
        title="投票"
        open={voteModalVisible}
        onCancel={() => setVoteModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setVoteModalVisible(false)}>
            取消
          </Button>,
          <Button
            key="vote"
            type="primary"
            loading={voteLoading}
            onClick={handleVote}
          >
            确认投票
          </Button>
        ]}
      >
        <Flex vertical gap={16} style={{ marginTop: 16 }}>
          <div>
            <Text strong>提案: {proposal.title}</Text>
          </div>

          <div>
            <Text strong>投票选项:</Text>
            <Radio.Group
              value={voteType}
              onChange={(e) => setVoteType(e.target.value)}
              style={{ marginTop: 8, width: '100%' }}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <Radio value={VoteType.For}>
                  <Tag color={VoteTypeColors[VoteType.For]}>赞成</Tag>
                </Radio>
                <Radio value={VoteType.Against}>
                  <Tag color={VoteTypeColors[VoteType.Against]}>反对</Tag>
                </Radio>
                <Radio value={VoteType.Abstain}>
                  <Tag color={VoteTypeColors[VoteType.Abstain]}>弃权</Tag>
                </Radio>
              </Space>
            </Radio.Group>
          </div>

          <div>
            <Text strong>投票理由 (可选):</Text>
            <TextArea
              rows={4}
              value={voteReason}
              onChange={(e) => setVoteReason(e.target.value)}
              placeholder="请输入您的投票理由..."
              maxLength={200}
              style={{ marginTop: 8 }}
            />
          </div>
        </Flex>
      </Modal>
      <Modal
        open={confirmModalVisible}
        title={confirmAction}
        onOk={handleConfirmAction}
        onCancel={() => setConfirmModalVisible(false)}
      >
        是否执行{confirmAction}
      </Modal>
    </>
  );
}
