'use client';

import { useMemo, useState } from 'react';
import {
  Card,
  Input,
  Select,
  Tag,
  Typography,
  Button,
  Space,
  Progress,
  Row,
  Col,
  Empty,
  Modal,
  Radio,
  message,
  Flex,
  Tooltip,
  Spin,
} from 'antd';
import { SearchOutlined, PlusOutlined, FieldTimeOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { keccak256, stringToBytes } from 'viem';
import { useGovernance } from '@/hooks/useGovernance';
import { Proposal, ProposalState, ProposalStateLabels } from '@/types/governance';
import { VoteType, VoteTypeLabels } from '@/types/governance';
import styles from './index.module.css';
import { useAccount } from 'wagmi';

const { Title, Paragraph, Text } = Typography;
const { Option } = Select;

const AVERAGE_BLOCK_TIME_SECONDS = 13;

const formatBlockNumber = (value?: number | null) => {
  if (value === null || value === undefined) return '--';
  const normalized = value < 0 ? 0 : value;
  return `#${normalized.toLocaleString()}`;
};

const formatCountdown = (blocksLeft: number) => {
  if (blocksLeft <= 0) {
    return '即将进入下一阶段';
  }

  const totalSeconds = blocksLeft * AVERAGE_BLOCK_TIME_SECONDS;
  const minutes = Math.floor(totalSeconds / 60);

  if (minutes < 1) {
    return `约 ${totalSeconds} 秒`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) {
    return `约 ${remainingMinutes} 分钟`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  if (days > 0) {
    return `约 ${days} 天 ${remainingHours} 小时`;
  }

  return `约 ${hours} 小时 ${remainingMinutes} 分钟`;
};

export default function ProposalList() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const {
    proposals,
    isLoading,
    currentBlock,
    governanceTimings,
    castVote,
    queueProposal,
    executeProposal,
  } = useGovernance();

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProposalState | 'all'>('all');
  const [voteModalOpen, setVoteModalOpen] = useState(false);
  const [voteType, setVoteType] = useState<VoteType>(VoteType.For);
  const [voteReason, setVoteReason] = useState('');
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const filteredProposals = useMemo(() => {
    return (
      proposals
        ?.filter((proposal) => {
          if (statusFilter === 'all') return true;
          return proposal.status === statusFilter;
        })
        .filter((proposal) => {
          if (!searchText) return true;
          const target = `${proposal.title}${proposal.description}${proposal.id}`.toLowerCase();
          return target.includes(searchText.toLowerCase());
        }) ?? []
    );
  }, [proposals, statusFilter, searchText]);

  const handleCreateProposal = () => {
    router.push('/proposals/create');
  };

  const openVoteModal = (proposal: Proposal) => {
    if (!isConnected) {
      message.warning('请先连接钱包');
      return;
    }
    setSelectedProposal(proposal);
    setVoteType(VoteType.For);
    setVoteReason('');
    setVoteModalOpen(true);
  };

  const submitVote = async () => {
    if (!selectedProposal) return;
    setActionLoading(true);
    try {
      await castVote(selectedProposal.proposalId.toString(), voteType, voteReason.trim() || undefined);
      message.success('投票提交成功');
      setVoteModalOpen(false);
      setVoteReason('');
    } catch (error: any) {
      console.error('Cast vote failed:', error);
      message.error(error?.message || '投票失败，请稍后再试');
    } finally {
      setActionLoading(false);
    }
  };

  const handleQueue = async (proposal: Proposal) => {
    Modal.confirm({
      title: '将提案排队执行',
      content: `确认将提案「${proposal.title}」排队吗？`,
      okText: '确认排队',
      cancelText: '取消',
      onOk: async () => {
        try {
          setActionLoading(true);
          const descriptionHash = keccak256(stringToBytes(proposal.description || ''));
          await queueProposal(proposal.proposalId.toString(), descriptionHash);
          message.success('提案已排队');
        } catch (error: any) {
          console.error('Queue proposal failed:', error);
          message.error(error?.message || '提案排队失败，请检查权限或状态');
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const handleExecute = async (proposal: Proposal) => {
    Modal.confirm({
      title: '执行提案',
      content: `确认执行提案「${proposal.title}」吗？`,
      okText: '确认执行',
      cancelText: '取消',
      onOk: async () => {
        try {
          setActionLoading(true);
          const descriptionHash = keccak256(stringToBytes(proposal.description || ''));
          await executeProposal(proposal.proposalId.toString(), descriptionHash);
          message.success('提案执行成功');
        } catch (error: any) {
          console.error('Execute proposal failed:', error);
          message.error(error?.message || '提案执行失败，请检查权限或状态');
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const getVotePercentages = (proposal: Proposal) => {
    const total = proposal.forVotes + proposal.againstVotes + proposal.abstainVotes;
    if (total === 0) {
      return {
        forPercent: 0,
        againstPercent: 0,
        abstainPercent: 0,
      };
    }

    return {
      forPercent: Number(((proposal.forVotes / total) * 100).toFixed(2)),
      againstPercent: Number(((proposal.againstVotes / total) * 100).toFixed(2)),
      abstainPercent: Number(((proposal.abstainVotes / total) * 100).toFixed(2)),
    };
  };

  const isVoteDisabled = (proposal: Proposal) => proposal.status !== ProposalState.Active;
  const isQueueDisabled = (proposal: Proposal) => proposal.status !== ProposalState.Succeeded;
  const isExecuteDisabled = (proposal: Proposal) => proposal.status !== ProposalState.Queued;

  const getStatusTiming = (proposal: Proposal) => {
    const { status, startBlock, endBlock } = proposal;
    if (status === ProposalState.Pending && typeof startBlock === 'number') {
      return {
        label: '预计开启区块',
        block: startBlock,
        countdown:
          currentBlock !== null
            ? formatCountdown(startBlock - currentBlock)
            : null,
      };
    }

    if (status === ProposalState.Active && typeof endBlock === 'number') {
      return {
        label: '预计结束区块',
        block: endBlock,
        countdown:
          currentBlock !== null
            ? formatCountdown(endBlock - currentBlock)
            : null,
      };
    }

    return null;
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div>
          <Title level={2}>治理提案</Title>
          <Paragraph type="secondary">
            浏览社区发起的所有提案，随时掌握投票进展与执行情况。
          </Paragraph>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateProposal} size="large">
          新增提案
        </Button>
      </div>

      <Card className={styles.filters} bordered={false}>
        <Space size={16} wrap>
          <Input
            allowClear
            placeholder="搜索提案标题或描述"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className={styles.searchInput}
          />
          <Select
            value={statusFilter === 'all' ? 'all' : statusFilter.toString()}
            style={{ minWidth: 160 }}
            onChange={(value) => setStatusFilter(value === 'all' ? 'all' : (Number(value) as ProposalState))}
          >
            <Option value="all">全部状态</Option>
            {Object.entries(ProposalStateLabels).map(([key, label]) => (
              <Option key={key} value={key}>
                {label}
              </Option>
            ))}
          </Select>
        </Space>
      </Card>

      <Spin spinning={isLoading || actionLoading}>
        <div className={styles.list}>
          {filteredProposals.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂时没有符合条件的提案" />
          ) : (
            filteredProposals.map((proposal) => {
              const { forPercent, againstPercent, abstainPercent } = getVotePercentages(proposal);
              const statusTiming = getStatusTiming(proposal);
              return (
                <Card key={proposal.id} className={styles.proposalCard} bordered={false}>
                  <div className={styles.cardHeader}>
                    <Tag color={proposal.statusColor || 'default'} className={styles.statusTag}>
                      {proposal.statusLabel || ProposalStateLabels[proposal.status]}
                    </Tag>
                    {statusTiming && (
                      <div className={styles.statusMeta}>
                        <Text className={styles.statusMetaLabel}>
                          {statusTiming.label}：{formatBlockNumber(statusTiming.block)}
                        </Text>
                        {statusTiming.countdown && (
                          <Text type="secondary" className={styles.statusMetaCountdown}>
                            {statusTiming.countdown}
                          </Text>
                        )}
                      </div>
                    )}
                    <Text type="secondary">提案 ID：{proposal.id}</Text>
                  </div>

                  <Title level={4} className={styles.proposalTitle}>
                    {proposal.title}
                  </Title>
                  <Paragraph className={styles.description}>{proposal.description}</Paragraph>

                  <Row gutter={[16, 16]} className={styles.voteSection}>
                    <Col xs={24} md={8}>
                      <Text className={styles.voteLabel}>赞成票</Text>
                      <Progress
                        percent={forPercent}
                        strokeColor="#52c41a"
                        format={() => `${proposal.forVotes} (${forPercent}%)`}
                      />
                    </Col>
                    <Col xs={24} md={8}>
                      <Text className={styles.voteLabel}>反对票</Text>
                      <Progress
                        percent={againstPercent}
                        strokeColor="#f5222d"
                        format={() => `${proposal.againstVotes} (${againstPercent}%)`}
                      />
                    </Col>
                    <Col xs={24} md={8}>
                      <Text className={styles.voteLabel}>弃权票</Text>
                      <Progress
                        percent={abstainPercent}
                        strokeColor="#bfbfbf"
                        format={() => `${proposal.abstainVotes} (${abstainPercent}%)`}
                      />
                    </Col>
                  </Row>

                  <Flex gap={24} vertical={false} wrap className={styles.blockInfo}>
                    <Space size={8}>
                      <FieldTimeOutlined />
                      <Text>
                        提案创建区块：
                        {formatBlockNumber(
                          proposal.creationBlock ??
                            (typeof proposal.startBlock === 'number' && governanceTimings
                              ? proposal.startBlock - governanceTimings.votingDelay
                              : undefined),
                        )}
                      </Text>
                    </Space>
                    <Space size={8}>
                      <FieldTimeOutlined />
                      <Text>投票开始区块：{formatBlockNumber(proposal.startBlock)}</Text>
                    </Space>
                    <Space size={8}>
                      <FieldTimeOutlined />
                      <Text>投票结束区块：{formatBlockNumber(proposal.endBlock)}</Text>
                    </Space>
                    <Space size={8}>
                      <FieldTimeOutlined />
                      <Text>
                        当前区块：
                        <Tooltip title="实时同步的链上区块高度">
                          <span>{formatBlockNumber(currentBlock ?? undefined)}</span>
                        </Tooltip>
                      </Text>
                    </Space>
                  </Flex>

                  <div className={styles.actions}>
                    <Space size={12} wrap>
                      <Button
                        type="primary"
                        disabled={isVoteDisabled(proposal)}
                        onClick={() => openVoteModal(proposal)}
                      >
                        投票
                      </Button>
                      <Button disabled={isQueueDisabled(proposal)} onClick={() => handleQueue(proposal)}>
                        排队
                      </Button>
                      <Button disabled={isExecuteDisabled(proposal)} onClick={() => handleExecute(proposal)}>
                        执行
                      </Button>
                    </Space>
                    <Button
                      type="link"
                      onClick={() => router.push(`/proposals/${proposal.id}/${proposal.proposalId}`)}
                    >
                      查看详情
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </Spin>

      <Modal
        title={selectedProposal ? `对提案「${selectedProposal.title}」投票` : '提案投票'}
        open={voteModalOpen}
        onCancel={() => setVoteModalOpen(false)}
        onOk={submitVote}
        okText="提交投票"
        cancelText="取消"
        confirmLoading={actionLoading}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Radio.Group value={voteType} onChange={(e) => setVoteType(e.target.value)} style={{ width: '100%' }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {Object.values(VoteType).filter((value) => typeof value === 'number').map((value) => (
                <Radio key={value as number} value={value as VoteType}>
                  {VoteTypeLabels[value as VoteType]}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
          <Input.TextArea
            rows={4}
            placeholder="可选：填写你的投票理由，帮助成员理解你的判断"
            value={voteReason}
            onChange={(e) => setVoteReason(e.target.value)}
          />
        </Space>
      </Modal>
    </div>
  );
}
