'use client';

import { useAccount, useBlockNumber, useChainId } from 'wagmi';
import { useCallback, useEffect, useState } from 'react';
import { Proposal, ProposalState, ProposalStateLabels, ProposalStateColors, Vote, VoteType } from '@/types/governance';
import { formatEther, encodeFunctionData } from 'viem';
import { SHARE_GOVERNOR_CONTRACT_ADDRESS, shareGovernorAbi, TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { publicClient, walletClient } from '@/funcs/client';
import { getGovernanceSettings } from '@/funcs/getGovernanceSettings';

export function useGovernance() {
  const { address, isConnected, chainId } = useAccount();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { data: blockNumber } = useBlockNumber();
  const [governanceSettings, setGovernanceSettings] = useState<{
    votingDelay: bigint;
    votingPeriod: bigint;
    quorumNumerator: bigint;
    proposalThreshold: bigint;
  }>();
  const [formattedProposals, setFormattedProposals] = useState<Proposal[]>([]);


  // 获取治理设置
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settings = await getGovernanceSettings();
        console.log("Governance settings", settings);
        setGovernanceSettings(settings);
      } catch (error) {
        console.error('Error fetching governance settings:', error);
      }
    };

    fetchSettings();
  }, []);

  // 获取提案列表
  useEffect(() => {
    const fetchProposals = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/proposals');
        if (!response.ok) {
          throw new Error('Failed to fetch proposals');
        }
        const data = await response.json();

        setProposals(data);
      } catch (error) {
        console.error('Error fetching proposals:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProposals();
  }, [blockNumber]); // 当区块高度更新时重新获取提案列表

  useEffect(() => {
    const formatAndSetProposals = async () => {
      if (!proposals.length) {
        setFormattedProposals([]);
        return;
      }

      try {
        const formatted = await Promise.all(
          proposals.map(async (proposal) => {
            const rawProposalId = proposal.proposalId as unknown;
            const onChainProposalId =
              typeof rawProposalId === 'bigint' ? rawProposalId : BigInt(rawProposalId as string | number);

            const [state, votes, snapshot, deadline] = await Promise.all([
              getProposalState(onChainProposalId),
              getProposalVotes(onChainProposalId),
              publicClient.readContract({
                address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
                abi: shareGovernorAbi,
                functionName: 'proposalSnapshot',
                args: [onChainProposalId],
              }) as Promise<bigint>,
              publicClient.readContract({
                address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
                abi: shareGovernorAbi,
                functionName: 'proposalDeadline',
                args: [onChainProposalId],
              }) as Promise<bigint>,
            ]);

            const votingDelayBlocks = governanceSettings ? Number(governanceSettings.votingDelay) : null;
            const creationBlock =
              votingDelayBlocks !== null ? Number(snapshot) - votingDelayBlocks : undefined;

            let quorum = undefined
            if (state === ProposalState.Active) {
              // quorum = await getProposalQuorum(blockNumber as bigint);
            }
            return {
              ...proposal,
              status: state,
              statusLabel: ProposalStateLabels[state],
              statusColor: ProposalStateColors[state],
              ...votes,
              creationBlock,
              startBlock: Number(snapshot),
              endBlock: Number(deadline),
              quorum,
            };
          })
        );
        setFormattedProposals(formatted as any);
      } catch (error) {
        console.error('Error formatting proposals:', error);
      }
    };

    formatAndSetProposals();
  }, [proposals, governanceSettings]);

  const refreshProposal = async (proposalId: bigint) => {
    try {
      const [state, votes, snapshot, deadline] = await Promise.all([
        getProposalState(proposalId),
        getProposalVotes(proposalId),
        publicClient.readContract({
          address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareGovernorAbi,
          functionName: 'proposalSnapshot',
          args: [proposalId],
        }) as Promise<bigint>,
        publicClient.readContract({
          address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareGovernorAbi,
          functionName: 'proposalDeadline',
          args: [proposalId],
        }) as Promise<bigint>,
      ]);

      const votingDelayBlocks = governanceSettings ? Number(governanceSettings.votingDelay) : null;
      const creationBlock =
        votingDelayBlocks !== null ? Number(snapshot) - votingDelayBlocks : undefined;

      setFormattedProposals((prev) =>
        prev.map((item) =>
          item.proposalId === proposalId
            ? {
                ...item,
                status: state,
                statusLabel: ProposalStateLabels[state],
                statusColor: ProposalStateColors[state],
                ...votes,
                creationBlock,
                startBlock: Number(snapshot),
                endBlock: Number(deadline),
              }
            : item,
        ),
      );
    } catch (error) {
      console.error('Error refreshing proposal:', error);
    }
  };
  // 获取单个提案状态
  const getProposalState = async (proposalId: bigint) => {
    const state = await publicClient.readContract({
      address: SHARE_GOVERNOR_CONTRACT_ADDRESS,
      abi: shareGovernorAbi,
      functionName: 'state',
      args: [proposalId],
    });
    return state as ProposalState;
  };
  // 获取单个提案详情
  const getProposal = async (proposalId: string): Promise<Proposal | null> => {
    try {
      // 在实际应用中，应该从合约获取提案详情
      // 这里返回模拟数据中的提案
      const proposal = proposals.find(p => p.id === proposalId);
      return proposal || null;
    } catch (error) {
      console.error(`Error fetching proposal ${proposalId}:`, error);
      return null;
    }
  };
  // 获取提案投票数据
  const getProposalVotes = async (proposalId: bigint) => {
    const proposal = await publicClient.readContract({
      address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
      abi: shareGovernorAbi,
      functionName: 'proposals',
      args: [proposalId]
    }) as any[];

    const voteData = {
      forVotes: Number(formatEther(proposal[5])),      // forVotes 在返回数组中的第6个位置
      againstVotes: Number(formatEther(proposal[6])),  // againstVotes 在第7个位置
      abstainVotes: Number(formatEther(proposal[7])),  // abstainVotes 在第8个位置
    };
    setFormattedProposals((prev) =>
      prev.map((item) =>
        item.proposalId === proposalId
          ? { ...item, ...voteData }
          : item,
      ),
    );
    return voteData;
  };
  // 获取提案的投票列表
  const getVotes = async (proposalId: string): Promise<Vote[]> => {
    try {
      // 在实际应用中，应该从合约或事件日志获取投票数据
      // 这里返回模拟数据
      const mockVotes: Vote[] = [
        {
          voter: '0x1234567890123456789012345678901234567890',
          support: VoteType.For,
          weight: 1000,
          reason: '这个提案将帮助我们扩大社区影响力',
          timestamp: new Date('2025-04-02')
        },
        {
          voter: '0x2345678901234567890123456789012345678901',
          support: VoteType.For,
          weight: 500,
          reason: '完全支持这个提案',
          timestamp: new Date('2025-04-03')
        },
        {
          voter: '0x3456789012345678901234567890123456789012',
          support: VoteType.Against,
          weight: 500,
          reason: '我认为现在不是增加支出的好时机',
          timestamp: new Date('2025-04-02')
        },
        {
          voter: '0x4567890123456789012345678901234567890123',
          support: VoteType.Abstain,
          weight: 200,
          reason: '我需要更多信息才能做决定',
          timestamp: new Date('2025-04-04')
        }
      ];

      return mockVotes;
    } catch (error) {
      console.error(`Error fetching votes for proposal ${proposalId}:`, error);
      return [];
    }
  };

  // 投票
  const castVote = async (proposalId: string, support: VoteType, reason?: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      const client = await walletClient(address, chainId);

      if (reason) {
        const { request } = await publicClient.simulateContract({
          address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareGovernorAbi,
          functionName: 'castVoteWithReason',
          args: [BigInt(proposalId), support, reason],
          account: address,
        });
        await client.writeContract(request);
      } else {
        const { request } = await publicClient.simulateContract({
          address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareGovernorAbi,
          functionName: 'castVote',
          args: [BigInt(proposalId), support],
          account: address,
        });
        await client.writeContract(request);
      }

      await refreshProposal(BigInt(proposalId));
      return true;
    } catch (error) {
      console.error('Error casting vote:', error);
      throw error;
    }
  };

  // 创建提案
  const createProposal = async (proposalData: {
    title: string;
    description: string;
    proposalType: string;
    targets: string[];
    values: string[];
    signatures: string[];
    calldatas: string[];
    shareSplitData?: {
      members: number;
      investors: number;
      market: number;
      reserved: number;
    };
  }) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }
      setIsLoading(true);
      const { title, description, proposalType, targets, values, signatures, calldatas, shareSplitData } = proposalData;
      console.log("proposalData:", proposalData)
      const encodedCalldata = [];

      if (proposalType === 'SHARE_SPLIT' && shareSplitData) {
        const functionAbi = {
          inputs: [
            {
              components: [
                { name: 'members', type: 'uint8' },
                { name: 'investors', type: 'uint8' },
                { name: 'market', type: 'uint8' },
                { name: 'reserved', type: 'uint8' }
              ],
              name: '_shareSplit',
              type: 'tuple'
            }
          ],
          name: 'updateShareSplit',
          outputs: [],
          stateMutability: 'nonpayable',
          type: 'function'
        };

        const encodedData = encodeFunctionData({
          abi: [functionAbi],
          functionName: 'updateShareSplit',
          args: [[
            shareSplitData.members,
            shareSplitData.investors,
            shareSplitData.market,
            shareSplitData.reserved
          ]]
        });

        encodedCalldata.push(encodedData);
      } else {
        encodedCalldata.push(calldatas[0] as `0x${string}`);
      }

      const client = await walletClient(address, chainId);


      console.log("targets::", targets)
      console.log("values::", values)
      console.log("encodedCalldata::", encodedCalldata)




      // 1. 首先模拟交易以获取提案ID
      const { request, result } = await publicClient.simulateContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'propose',
        args: [
          targets as `0x${string}`[],
          values.map(v => BigInt(v)),
          encodedCalldata,
          description
        ],
        account: address,
      }) as any;
      const proposalIdString = result.toString();
      console.log('提案ID (字符串):', proposalIdString);
      console.log('模拟交易结果:', result);
      // 2. 执行实际交易
      const hash = await client.writeContract(request);

      // 3. 等待交易完成并计算关键区块
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const baseBlockNumber = Number(receipt.blockNumber);
      const votingDelay = Number(governanceSettings?.votingDelay ?? 0n);
      const votingPeriod = Number(governanceSettings?.votingPeriod ?? 0n);
      const votingStartBlock = baseBlockNumber + votingDelay;
      const votingEndBlock = votingStartBlock + votingPeriod;

      console.log('Current block number:', blockNumber);
      console.log('Voting delay:', governanceSettings?.votingDelay?.toString());
      console.log('Receipt block number:', receipt.blockNumber);
      console.log('Voting start block:', votingStartBlock);
      console.log('Voting end block:', votingEndBlock);

      console.log('交易收据:', receipt);
      // 保存到数据库
      const response = await fetch('/api/proposals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          description,
          proposalType,
          proposer: address,
          targets,
          values,
          signatures,
          calldatas,
          proposalId: proposalIdString, // 使用实际的提案ID
          shareSplitData: proposalType === 'SHARE_SPLIT' ? shareSplitData : undefined,
          startBlock: votingStartBlock,
          endBlock: votingEndBlock,
        }),
      });
      setIsLoading(false);
      if (!response.ok) {
        throw new Error('保存提案到数据库失败');
      }

      return await response.json();
    } catch (error) {
      setIsLoading(false);
      console.error('Error creating proposal:', error);
      throw error;
    }
  };

  // 执行提案
  const executeProposal = async (proposalId: string, descriptionHash: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      // 从链上获取提案动作详情
      const [targets, values, signatures, calldatas] = await publicClient.readContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'getActions',
        args: [BigInt(proposalId)]
      });
      const dataa = await publicClient.readContract({
        address: TREASURY_CONTRACT_ADDRESS,
        abi: treasuryAbi,
        functionName: 'getMinDelay',
      });
      console.log("dataa:", dataa)
      const client = await walletClient(address, chainId);

      const { request } = await publicClient.simulateContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'execute',
        args: [
          targets,
          values,
          calldatas,
          descriptionHash as `0x${string}`
        ],
        account: address,
      });

      await client.writeContract(request);
      return true;
    } catch (error) {
      console.error('Error executing proposal:', error);
      throw error;
    }
  };

  // 获取用户的投票权
  const getVotingPower = useCallback(async (address: any, blockNumber: any) => {
    try {
      if (!isConnected || !address || !blockNumber) {
        return '0';
      }

      // 使用 publicClient 直接调用合约
      const data = await publicClient.readContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'getVotes',
        args: [address, blockNumber - BigInt(1)],
      });

      return data ? formatEther(data as bigint) : '0';
    } catch (error) {
      console.error('Error getting voting power:', error);
      return '0';
    }
  }, [isConnected,]); // Add dependencies

  const getProposalThreshold = async () => {
    try {
      if (!isConnected || !address) {
        return 0;
      }

      // 使用 publicClient 直接调用合约
      const data = await publicClient.readContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'proposalThreshold',
        args: [],
      });

      console.log("proposalThreshold111:", data);

      return data as bigint;
    } catch (error) {
      console.error('Error getting getProposalThreshold:', error);
      return '0';
    }
  };

  // 取消提案
  const cancelProposal = async (
    proposalId: string,
    targets: string[],
    values: number[],
    calldatas: string[],
    descriptionHash: string
  ) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      const client = await walletClient(address, chainId);

      const { request } = await publicClient.simulateContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'cancel',
        args: [
          targets as `0x${string}`[],
          values.map(v => BigInt(v)),
          calldatas as `0x${string}`[],
          descriptionHash as `0x${string}`
        ],
        account: address,
      });

      await client.writeContract(request);

      return true;
    } catch (error) {
      console.error('Error canceling proposal:', error);
      throw error;
    }
  };

  const queueProposal = async (proposalId: string, descriptionHash: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      // 从链上获取提案动作详情
      const [targets, values, signatures, calldatas] = await publicClient.readContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'getActions',
        args: [BigInt(proposalId)]
      });

      console.log("target:", targets)
      console.log("values:", values)
      console.log("calldatas:", calldatas)
      console.log("descriptionHash:", descriptionHash)
      const client = await walletClient(address, chainId);

      const { request } = await publicClient.simulateContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'queue',
        args: [
          targets,
          values,
          calldatas,
          descriptionHash as `0x${string}`
        ],
        account: address,
      });

      await client.writeContract(request);
      return true;
    } catch (error) {
      console.error('Error queueing proposal:', error);
      throw error;
    }
  };

  return {
    proposals: formattedProposals,
    isLoading,
    currentBlock: blockNumber ? Number(blockNumber) : null,
    governanceTimings: governanceSettings
      ? {
          votingDelay: Number(governanceSettings.votingDelay),
          votingPeriod: Number(governanceSettings.votingPeriod),
        }
      : null,
    getProposal,
    getVotes,
    castVote,
    createProposal,
    executeProposal,
    queueProposal,
    cancelProposal,
    getVotingPower,
    getProposalThreshold,
    getProposalState,
    getProposalVotes
  };
}
