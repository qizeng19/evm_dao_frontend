'use client';

import { Card, Flex, Typography, Spin, Divider, Tag, Button } from 'antd';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useMembership } from '@/hooks/useMembership';
import { formatEther } from 'viem';
import styles from './index.module.css';
import { useCallback, useEffect, useState } from 'react';
import { useReadContract } from 'wagmi';
import { TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { InvestModal } from '../InvestModal';
import { InvestmentSettings } from '@/types/treasury';
import { publicClient } from '@/funcs/client';
const { Title, Text } = Typography;


interface WalletConnectProps {
  onDataUpdate?: () => void;
}
export default function WalletConnect({ onDataUpdate }: WalletConnectProps) {
  const {
    isConnected,
    address,
    ethBalance,
    membershipStatus,
    shareInfo,
    isLoading,
    fetchMembershipDetails
  } = useMembership();
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investmentSettings, setInvestmentSettings] = useState<InvestmentSettings>();
  const handleDataUpdate = useCallback(async () => {
    await fetchMembershipDetails();
    onDataUpdate?.(); // 调用父组件传入的更新函数
  }, [fetchMembershipDetails, onDataUpdate]);

  const handleModalClose = useCallback(() => {
    setShowInvestModal(false);
    handleDataUpdate();
  }, [handleDataUpdate]);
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

  if (isLoading) {
    return (
      <Card className={styles.walletCard}>
        <Flex align="center" justify="center" style={{ height: '200px' }}>
          <Spin size="large" tip="加载中..." />
        </Flex>
      </Card>
    );
  }

  return (
    <Card
      className={styles.walletCard}
      title={
        <Flex justify="space-between" align="center">
          <Title level={4} style={{ margin: 0 }}>DAO 身份信息</Title>
          <ConnectButton showBalance={false} />
        </Flex>
      }
    >
      {isConnected ? (
        <>
          <Flex vertical gap={16}>
            <Flex justify="space-between" align="center">
              <Text strong>账户地址:</Text>
              <Text copyable={{ text: address || '' }}>
                {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '未连接'}
              </Text>
            </Flex>

            <Flex justify="space-between" align="center">
              <Text strong>ETH 余额:</Text>
              <Text>
                {ethBalance ? `${Number(formatEther(ethBalance.value)).toFixed(4)} ETH` : '0 ETH'}
              </Text>
            </Flex>

            <Divider style={{ margin: '12px 0' }} />

            <Flex justify="space-between" align="center">
              <Text strong>会员状态:</Text>
              {membershipStatus.hasMembership ? (
                <Tag color="green">
                  持有会员 NFT #{membershipStatus.tokenId}
                  {membershipStatus.isInvestor && ' (投资者)'}
                </Tag>
              ) : (
                <Tag color="red">未持有会员 NFT</Tag>
              )}
            </Flex>

            <Flex justify="space-between" align="center">
              <Text strong>Share 代币:</Text>
              <Text>{shareInfo.balance} SHARE</Text>
            </Flex>

            <Flex justify="space-between" align="center">
              <Text strong>投票权:</Text>
              <Text>{shareInfo.delegatedVotes} 票</Text>
            </Flex>
          </Flex>

          {!membershipStatus.hasMembership && investmentSettings?.enableInvestment && (
            <Flex justify="center" style={{ marginTop: '16px' }}>
              <Button
                type="primary"
                onClick={() => setShowInvestModal(true)}
                disabled={!investmentSettings.enableInvestment}
              >
                申请加入 DAO
              </Button>
              <InvestModal
                open={showInvestModal}
                onClose={handleModalClose}
                minInvestAmount={investmentSettings.investThresholdInETH}
                investRatio={investmentSettings.investRatioInETH}
                supportedTokens={investmentSettings.investInERC20 || []}
                tokenThresholds={investmentSettings.investThresholdInERC20}
                tokenRatios={investmentSettings.investRatioInERC20}
              />
            </Flex>
          )}
        </>
      ) : (
        <Flex vertical align="center" justify="center" gap={16} style={{ padding: '32px 0' }}>
          <Text>请连接钱包以查看您的 DAO 身份信息</Text>
          <ConnectButton />
        </Flex>
      )}
    </Card>
  );
}
