'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Card,
  Typography,
  Tag,
  Space,
  Row,
  Col,
  Button,
  Form,
  Input,
  message,
  Divider,
  List,
  Skeleton,
} from 'antd';
import { useAccount } from 'wagmi';
import { useMembership } from '@/hooks/useMembership';
import { useGovernance } from '@/hooks/useGovernance';
import { Proposal, ProposalState, ProposalStateLabels } from '@/types/governance';
import { SHARE_CONTRACT_ADDRESS, shareAbi, SHARE_GOVERNOR_CONTRACT_ADDRESS, shareGovernorAbi } from '@/funcs/getAbiAndAdress';
import { publicClient, walletClient } from '@/funcs/client';
import styles from './page.module.css';
import { useRouter } from 'next/navigation';

const { Title, Paragraph, Text } = Typography;

const getProposalKey = (proposal: Proposal) =>
  proposal.id ? String(proposal.id) : proposal.proposalId ? proposal.proposalId.toString() : '';

export default function MePage() {
  const { address, isConnected, chainId } = useAccount();
  const { membershipStatus, shareInfo, ethBalance, fetchMembershipDetails } = useMembership();
  const { proposals } = useGovernance();
  const router = useRouter();

  const [delegateAddress, setDelegateAddress] = useState<string | null>(null);
  const [voteStatusMap, setVoteStatusMap] = useState<Record<string, boolean>>({});
  const [delegateForm] = Form.useForm();
  const [isDelegating, setIsDelegating] = useState(false);
  const [isLoadingVotes, setIsLoadingVotes] = useState(false);

  const fetchDelegateAddress = useCallback(async () => {
    if (!address || !isConnected) {
      setDelegateAddress(null);
      return;
    }

    try {
      const delegate = await publicClient.readContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'delegates',
        args: [address as `0x${string}`],
      });
      setDelegateAddress(delegate as string);
    } catch (error) {
      console.error('Error fetching delegate address:', error);
    }
  }, [address, isConnected]);

  useEffect(() => {
    fetchDelegateAddress();
  }, [fetchDelegateAddress]);

  const checkHasVoted = useCallback(
    async (proposalId: bigint) => {
      if (!address) return false;
      try {
        const result = await publicClient.readContract({
          address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareGovernorAbi,
          functionName: 'hasVoted',
          args: [proposalId, address as `0x${string}`],
        });
        return Boolean(result);
      } catch (error) {
        console.error('Error checking vote status:', error);
        return false;
      }
    },
    [address],
  );

  useEffect(() => {
    if (!address || !proposals?.length) {
      setVoteStatusMap({});
      return;
    }

    let cancelled = false;

    const fetchStatuses = async () => {
      setIsLoadingVotes(true);
      try {
        const entries = await Promise.all(
          proposals.map(async (proposal) => {
            if (!proposal.proposalId) return [getProposalKey(proposal), false] as const;
            const hasVoted = await checkHasVoted(proposal.proposalId);
            return [getProposalKey(proposal), hasVoted] as const;
          }),
        );

        if (!cancelled) {
          setVoteStatusMap(Object.fromEntries(entries));
        }
      } catch (error) {
        console.error('Error fetching vote status map:', error);
      } finally {
        if (!cancelled) {
          setIsLoadingVotes(false);
        }
      }
    };

    fetchStatuses();

    return () => {
      cancelled = true;
    };
  }, [address, proposals, checkHasVoted]);

  const pendingVotes = useMemo(
    () =>
      proposals?.filter((proposal) => {
        const key = getProposalKey(proposal);
        return proposal.status === ProposalState.Active && !voteStatusMap[key];
      }) ?? [],
    [proposals, voteStatusMap],
  );

  const votedProposals = useMemo(
    () =>
      proposals?.filter((proposal) => {
        const key = getProposalKey(proposal);
        return voteStatusMap[key];
      }) ?? [],
    [proposals, voteStatusMap],
  );

  const totalVotesCast = votedProposals.length;
  const totalActiveProposals = proposals?.filter((proposal) => proposal.status === ProposalState.Active).length ?? 0;

  const handleDelegateSubmit = async (values: { delegateTo: string }) => {
    if (!address || !isConnected) {
      message.warning('请先连接钱包');
      return;
    }

    try {
      setIsDelegating(true);
      const client = await walletClient(address, chainId);

      const { request } = await publicClient.simulateContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'delegate',
        args: [values.delegateTo as `0x${string}`],
        account: address,
      });

      await client.writeContract(request);

      message.success('委托投票权成功');
      delegateForm.resetFields();
      await fetchMembershipDetails();
      await fetchDelegateAddress();
    } catch (error: any) {
      console.error('Delegate vote failed:', error);
      message.error(error?.message || '委托失败，请检查地址或稍后重试');
    } finally {
      setIsDelegating(false);
    }
  };

  const ethBalanceText = useMemo(() => {
    if (!ethBalance) return '0';
    return Number(ethBalance.formatted).toFixed(4);
  }, [ethBalance]);

  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <Title level={2}>我的页面</Title>
        <Paragraph>
          查看个人的成员身份与投票情况，随时管理投票委托，与社区保持同步。
        </Paragraph>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card className={styles.sectionCard} bordered={false}>
            <Title level={4}>身份概览</Title>
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <div className={styles.infoRow}>
                <Text type="secondary">钱包地址</Text>
                <Text copyable={{ text: address || '' }}>
                  {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '未连接'}
                </Text>
              </div>
              <div className={styles.infoRow}>
                <Text type="secondary">ETH 余额</Text>
                <Text>{`${ethBalanceText} ETH`}</Text>
              </div>
              <div className={styles.infoRow}>
                <Text type="secondary">会员状态</Text>
                {membershipStatus.hasMembership ? (
                  <Tag color="green">
                    已加入 DAO
                    {membershipStatus.tokenId !== undefined ? ` · NFT #${membershipStatus.tokenId}` : ''}
                  </Tag>
                ) : (
                  <Tag color="red">未持有 DAO 会员 NFT</Tag>
                )}
              </div>
              <div className={styles.infoRow}>
                <Text type="secondary">Share 代币</Text>
                <Text>{shareInfo.balance} SHARE</Text>
              </div>
              <div className={styles.infoRow}>
                <Text type="secondary">投票权</Text>
                <Text>{shareInfo.delegatedVotes} 票</Text>
              </div>
              <div className={styles.infoRow}>
                <Text type="secondary">当前委托</Text>
                <Text>
                  {delegateAddress && delegateAddress !== '0x0000000000000000000000000000000000000000'
                    ? `${delegateAddress.slice(0, 6)}...${delegateAddress.slice(-4)}`
                    : '未委托'}
                </Text>
              </div>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card className={styles.sectionCard} bordered={false}>
            <Title level={4}>管理投票委托</Title>
            <Paragraph type="secondary">
              将投票权委托给可信任的地址，他们可以代表你参与提案投票。你随时可以重新设置或取消委托。
            </Paragraph>
            <Form layout="vertical" form={delegateForm} onFinish={handleDelegateSubmit}>
              <Form.Item
                name="delegateTo"
                label="委托地址"
                rules={[
                  { required: true, message: '请输入要委托的地址' },
                  {
                    pattern: /^0x[a-fA-F0-9]{40}$/,
                    message: '请输入有效的以太坊地址',
                  },
                ]}
              >
                <Input placeholder="0x..." />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={isDelegating} block>
                  设置委托
                </Button>
              </Form.Item>
            </Form>
            <Divider />
            <Text type="secondary">
              提示：如果输入自己的地址，即可取回投票权，恢复为自我行使投票。
            </Text>
          </Card>
        </Col>
      </Row>

      <Card className={styles.sectionCard} bordered={false}>
        <div className={styles.sectionHeader}>
          <Title level={4}>投票动态</Title>
          <Space size={24}>
            <div className={styles.stat}>
              <Text type="secondary">已投提案</Text>
              <Title level={3} className={styles.statValue}>
                {totalVotesCast}
              </Title>
            </div>
            <div className={styles.stat}>
              <Text type="secondary">待处理投票</Text>
              <Title level={3} className={styles.statValue} data-highlight={pendingVotes.length > 0}>
                {pendingVotes.length}
              </Title>
            </div>
            <div className={styles.stat}>
              <Text type="secondary">活跃提案</Text>
              <Title level={3} className={styles.statValue}>
                {totalActiveProposals}
              </Title>
            </div>
          </Space>
        </div>

        <Row gutter={[24, 24]}>
          <Col xs={24} md={12}>
            <div className={styles.voteList}>
              <Title level={5}>待投票提案</Title>
              {isLoadingVotes ? (
                <Skeleton active paragraph={{ rows: 3 }} />
              ) : pendingVotes.length === 0 ? (
                <Text type="secondary">当前没有待处理的投票。</Text>
              ) : (
                <List
                  itemLayout="vertical"
                  dataSource={pendingVotes}
                  renderItem={(proposal) => (
                    <List.Item key={getProposalKey(proposal)}>
                      <List.Item.Meta
                        title={proposal.title}
                        description={
                          <Space>
                            <Tag color="blue">进行中</Tag>
                            <Text type="secondary">结束区块：{proposal.endBlock ?? '--'}</Text>
                          </Space>
                        }
                      />
                      <Space>
                        <Button
                          type="primary"
                          onClick={() => router.push(`/proposals/${proposal.id}/${proposal.proposalId}`)}
                        >
                          前往投票
                        </Button>
                      </Space>
                    </List.Item>
                  )}
                />
              )}
            </div>
          </Col>

          <Col xs={24} md={12}>
            <div className={styles.voteList}>
              <Title level={5}>我已参与的提案</Title>
              {isLoadingVotes ? (
                <Skeleton active paragraph={{ rows: 3 }} />
              ) : votedProposals.length === 0 ? (
                <Text type="secondary">还没有投票记录，去支持一个提案吧！</Text>
              ) : (
                <List
                  itemLayout="vertical"
                  dataSource={votedProposals}
                  renderItem={(proposal) => (
                    <List.Item key={getProposalKey(proposal)}>
                      <List.Item.Meta
                        title={proposal.title}
                        description={
                          <Space>
                            <Tag color={proposal.statusColor || 'default'}>
                              {proposal.statusLabel || ProposalStateLabels[proposal.status]}
                            </Tag>
                            <Text type="secondary">提案 ID：{proposal.id}</Text>
                          </Space>
                        }
                      />
                      <Button
                        type="link"
                        onClick={() => router.push(`/proposals/${proposal.id}/${proposal.proposalId}`)}
                      >
                        查看详情
                      </Button>
                    </List.Item>
                  )}
                />
              )}
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  );
}
