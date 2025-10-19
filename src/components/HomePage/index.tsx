'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Typography, Statistic, Row, Col, Tag, Flex, message } from 'antd';
import { ThunderboltOutlined, TeamOutlined, SafetyOutlined, BankOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useGovernance } from '@/hooks/useGovernance';
import { useTreasury } from '@/hooks/useTreasury';
import { useMembership } from '@/hooks/useMembership';
import { ProposalState } from '@/types/governance';
import { InvestModal } from '@/components/InvestModal';
import { InvestmentSettings } from '@/types/treasury';
import { TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { publicClient } from '@/funcs/client';
import styles from './index.module.css';

const { Title, Paragraph, Text } = Typography;

const highlights = [
  {
    title: '链上治理',
    description: '所有的提案、投票和执行都记录在链上，透明可追溯。',
    icon: <SafetyOutlined />,
  },
  {
    title: '社区驱动',
    description: '由成员共同决定组织发展方向，真正做到自治与共创。',
    icon: <TeamOutlined />,
  },
  {
    title: '资产透明',
    description: '金库管理自动化，资产流向公开可查，确保资金安全。',
    icon: <BankOutlined />,
  },
];

const journey = [
  {
    title: '1. 连接钱包',
    description: '使用你信任的钱包（如 MetaMask）安全登录平台。',
  },
  {
    title: '2. 申请加入',
    description: '提交入会申请并完成认购，获取 DAO 会员身份。',
  },
  {
    title: '3. 参与治理',
    description: '创建或投票支持提案，与社区一起推动组织发展。',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { proposals } = useGovernance();
  const { assets } = useTreasury();
  const { membershipStatus, shareInfo } = useMembership();
  const [messageApi, contextHolder] = message.useMessage();
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investmentSettings, setInvestmentSettings] = useState<InvestmentSettings>();

  useEffect(() => {
    const fetchInvestmentSettings = async () => {
      try {
        const data: any = await publicClient.readContract({
          address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
          abi: treasuryAbi,
          functionName: 'investmentSettings',
        });

        if (data) {
          setInvestmentSettings({
            enableInvestment: data[0],
            investThresholdInETH: data[1],
            investRatioInETH: data[2],
            investInERC20: data[3],
            investThresholdInERC20: data[4],
            investRatioInERC20: data[5],
          });
        }
      } catch (error) {
        console.error('Error fetching investment settings:', error);
      }
    };

    fetchInvestmentSettings();
  }, []);

  const handleJoinClick = useCallback(() => {
    if (membershipStatus.hasMembership) {
      router.push('/proposals');
      return;
    }

    if (investmentSettings?.enableInvestment) {
      setShowInvestModal(true);
      return;
    }

    messageApi.warning('当前暂未开放加入通道，请稍后再试');
  }, [investmentSettings?.enableInvestment, membershipStatus.hasMembership, messageApi, router]);

  const handleModalClose = useCallback(() => {
    setShowInvestModal(false);
  }, []);

  const activeProposals = useMemo(
    () => proposals?.filter((proposal) => proposal.status === ProposalState.Active).length ?? 0,
    [proposals],
  );

  const executedProposals = useMemo(
    () => proposals?.filter((proposal) => proposal.status === ProposalState.Executed).length ?? 0,
    [proposals],
  );

  const totalAssetValue = useMemo(
    () => assets?.reduce((total, asset) => total + (asset.value || 0), 0) ?? 0,
    [assets],
  );

  return (
    <div className={styles.page}>
      {contextHolder}
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <Title level={1} className={styles.heroTitle}>
            构建一个高效协作的链上 DAO 组织
          </Title>
          <Paragraph className={styles.heroSubtitle}>
            通过透明的治理流程与安全的资产管理工具，让每一位成员都能参与决策、贡献力量，共同推动社区成长。
          </Paragraph>
          <div className={styles.heroActions}>
            <Button type="primary" size="large" onClick={handleJoinClick}>
              {membershipStatus.hasMembership ? '进入治理' : '加入 DAO'}
            </Button>
            <Button size="large" onClick={() => router.push('/proposals')}>
              查看提案
            </Button>
          </div>
          <Flex gap={12} wrap className={styles.heroBadges}>
            {membershipStatus.hasMembership ? (
              <Tag color="green">已加入 DAO</Tag>
            ) : (
              <Tag color="blue">尚未加入 DAO</Tag>
            )}
            <Tag color="purple">持有投票权：{shareInfo.delegatedVotes}</Tag>
          </Flex>
        </div>

        <Card className={styles.heroStats}>
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <div className={styles.statCard}>
                <Text type="secondary">活跃提案</Text>
                <Statistic value={activeProposals} suffix="个" />
              </div>
            </Col>
            <Col span={12}>
              <div className={styles.statCard}>
                <Text type="secondary">已执行提案</Text>
                <Statistic value={executedProposals} suffix="个" />
              </div>
            </Col>
            <Col span={24}>
              <div className={styles.statCard}>
                <Text type="secondary">金库资产估值</Text>
                <Statistic precision={2} value={totalAssetValue} prefix="$" />
              </div>
            </Col>
          </Row>
        </Card>
      </section>

      <section className={styles.section}>
        <Title level={3} className={styles.sectionTitle}>
          DAO 核心能力
        </Title>
        <Row gutter={[24, 24]}>
          {highlights.map((item) => (
            <Col xs={24} md={8} key={item.title}>
              <Card className={styles.featureCard} bordered={false}>
                <div className={styles.featureIcon}>{item.icon}</div>
                <Title level={4}>{item.title}</Title>
                <Paragraph>{item.description}</Paragraph>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      <section className={styles.section}>
        <Title level={3} className={styles.sectionTitle}>
          参与 DAO 的旅程
        </Title>
        <Row gutter={[24, 24]}>
          {journey.map((item) => (
            <Col xs={24} md={8} key={item.title}>
              <Card className={styles.stepCard} bordered={false}>
                <Title level={4}>{item.title}</Title>
                <Paragraph>{item.description}</Paragraph>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      <Card className={styles.ctaCard} bordered={false}>
        <Flex align="center" justify="space-between" gap={16} wrap>
          <div>
            <Title level={3}>准备好与社区一起共治共建了吗？</Title>
            <Paragraph>
              加入 DAO，发起提案、参与投票，与成员携手定义组织的未来。
            </Paragraph>
          </div>
          <Button type="primary" size="large" icon={<ThunderboltOutlined />} onClick={() => router.push('/members')}>
            立即加入
          </Button>
        </Flex>
      </Card>
      <InvestModal
        open={showInvestModal && !!investmentSettings}
        onClose={handleModalClose}
        minInvestAmount={investmentSettings?.investThresholdInETH ?? BigInt(0)}
        investRatio={investmentSettings?.investRatioInETH ?? BigInt(0)}
        supportedTokens={investmentSettings?.investInERC20 ?? []}
        tokenThresholds={investmentSettings?.investThresholdInERC20 ?? []}
        tokenRatios={investmentSettings?.investRatioInERC20 ?? []}
      />
    </div>
  );
}
