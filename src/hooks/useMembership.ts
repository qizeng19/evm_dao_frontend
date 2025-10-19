'use client';

import { useAccount, useBalance } from 'wagmi';
import { useCallback, useEffect, useState } from 'react';
import { NFTMembershipStatus, ShareInfo } from '@/types/membership';
import { formatEther } from 'viem';
import {
  membershipAbi,
  MEMBERSHIP_CONTRACT_ADDRESS,
  shareAbi,
  SHARE_CONTRACT_ADDRESS
} from '@/funcs/getAbiAndAdress';
import { publicClient } from '@/funcs/client';

export function useMembership() {
  const { address, isConnected } = useAccount();
  const [membershipStatus, setMembershipStatus] = useState<NFTMembershipStatus>({
    hasMembership: false,
    tokenIds: [],
  });
  const [shareInfo, setShareInfo] = useState<ShareInfo>({ balance: '0', delegatedVotes: '0' });
  const [isLoading, setIsLoading] = useState(true);
  const [membershipBalance, setMembershipBalance] = useState<bigint>(BigInt(0));
  const [shareBalance, setShareBalance] = useState<bigint>(BigInt(0));
  const [delegatedVotes, setDelegatedVotes] = useState<bigint>(BigInt(0));
  // 获取ETH余额
  const { data: ethBalance } = useBalance({
    address: address,
  });
  // Add getMembershipBalance function
  const getMembershipBalance = async (address: string) => {
    try {
      const balance = await publicClient.readContract({
        address: MEMBERSHIP_CONTRACT_ADDRESS as `0x${string}`,
        abi: membershipAbi,
        functionName: 'balanceOf',
        args: [address as `0x${string}`],
      });
      return balance as bigint;
    } catch (error) {
      console.error('Error getting membership balance:', error);
      return BigInt(0);
    }
  };

  const getShareBalance = async (address: string) => {
    try {
      const balance = await publicClient.readContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'balanceOf',
        args: [address as `0x${string}`],
      });
      return balance as bigint;
    } catch (error) {
      console.error('Error getting share balance:', error);
      return BigInt(0);
    }
  };

  const getDelegatedVotes = async (address: string) => {
    try {
      const votes = await publicClient.readContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'getVotes',
        args: [address as `0x${string}`],
      });
      return votes as bigint;
    } catch (error) {
      console.error('Error getting delegated votes:', error);
      return BigInt(0);
    }
  };



  useEffect(() => {
    const fetchShareData = async () => {
      if (!isConnected || !address) return;

      try {
        const [balance, votes, membershipBalance] = await Promise.all([
          getShareBalance(address),
          getDelegatedVotes(address),
          getMembershipBalance(address),
        ]);

        setShareBalance(balance as bigint);
        setDelegatedVotes(votes as bigint);
        setMembershipBalance(membershipBalance as bigint);
      } catch (error) {
        console.error('Error fetching share data:', error);
      }
    };

    fetchShareData();
  }, [address, isConnected]);


  const fetchMembershipDetails = useCallback(async () => {
    if (!isConnected || !address) {
      setMembershipStatus({ hasMembership: false, tokenIds: [] });
      setShareInfo({ balance: '0', delegatedVotes: '0' });
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      // 获取所有链上数据
      const [balance, votes, membershipBalance] = await Promise.all([
        getShareBalance(address),
        getDelegatedVotes(address),
        getMembershipBalance(address),
      ]);

      // 更新状态
      setShareBalance(balance);
      setDelegatedVotes(votes);
      setMembershipBalance(membershipBalance);

      // 处理NFT会员状态
      if (membershipBalance && Number(membershipBalance) > 0) {
        const tokenIds = await getMembershipTokenIds(address, membershipBalance);
        let isInvestor = false;

        if (tokenIds.length > 0) {
          try {
            const investorFlags = await Promise.all(
              tokenIds.map((tokenId) =>
                publicClient.readContract({
                  address: MEMBERSHIP_CONTRACT_ADDRESS as `0x${string}`,
                  abi: membershipAbi,
                  functionName: 'isInvestor',
                  args: [BigInt(tokenId)],
                }),
              ),
            );
            isInvestor = investorFlags.some(Boolean);
          } catch (err) {
            console.error('Error checking investor status:', err);
          }
        }

        setMembershipStatus({
          hasMembership: true,
          tokenId: tokenIds[0],
          tokenIds,
          isInvestor,
        });
      } else {
        setMembershipStatus({ hasMembership: false, tokenIds: [] });
      }

      // 处理Share代币信息
      if (balance) {
        setShareInfo({
          balance: formatEther(balance),
          delegatedVotes: votes ? formatEther(votes) : '0',
        });
      }
    } catch (error) {
      console.error('Error fetching membership details:', error);
      // 出错时重置状态
      setMembershipStatus({ hasMembership: false, tokenIds: [] });
      setShareInfo({ balance: '0', delegatedVotes: '0' });
    } finally {
      setIsLoading(false);
    }
  }, [address, isConnected, getShareBalance, getDelegatedVotes, getMembershipBalance]);

  useEffect(() => {
    fetchMembershipDetails();
  }, []);

  return {
    isConnected,
    address,
    ethBalance,
    membershipStatus,
    shareInfo,
    isLoading,
    fetchMembershipDetails,
    getDelegatedVotes
  };
}
  const getMembershipTokenIds = async (owner: string, balanceOverride?: bigint) => {
    try {
      const balance = balanceOverride ?? (await getMembershipBalance(owner));
      const count = Number(balance);
      if (!Number.isFinite(count) || count <= 0) return [];

      const tokenIds: number[] = [];
      for (let i = 0; i < count; i++) {
        const tokenId = await publicClient.readContract({
          address: MEMBERSHIP_CONTRACT_ADDRESS as `0x${string}`,
          abi: membershipAbi,
          functionName: 'tokenOfOwnerByIndex',
          args: [owner as `0x${string}`, BigInt(i)],
        });
        tokenIds.push(Number(tokenId));
      }
      return tokenIds;
    } catch (error) {
      console.error('Error getting membership token IDs:', error);
      return [];
    }
  };
