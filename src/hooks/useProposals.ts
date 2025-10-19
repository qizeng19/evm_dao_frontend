import { useAccount, useBlockNumber, useReadContract } from 'wagmi';
import { formatEther } from 'viem';

import { publicClient, walletClient } from '@/funcs/client';

import { SHARE_GOVERNOR_CONTRACT_ADDRESS, shareGovernorAbi } from '@/funcs/getAbiAndAdress';
import { useEffect, useState } from 'react';
import { Vote, VoteType } from '@/types/governance';

export interface Proposal {
    id: string;
    title: string;
    description: string;
    proposer: string;
    status: ProposalState;
    startBlock: bigint;
    endBlock: bigint;
    forVotes: string;
    againstVotes: string;
    abstainVotes: string;
    quorum?: string;
}

export enum ProposalState {
    Pending,
    Active,
    Canceled,
    Defeated,
    Succeeded,
    Queued,
    Expired,
    Executed
}


export function useProposals() {
    const [proposals, setProposals] = useState<any[]>([]);
    const { address, isConnected, chainId } = useAccount();
    const [isLoading, setIsLoading] = useState(true);
    const { data: blockNumber } = useBlockNumber({ watch: true });


    const [formattedProposals, setFormattedProposals] = useState<Proposal[]>([]);


    // 投票
    const castVote = async (proposalId: string, support: VoteType, reason?: string) => {
        console.log("castVote", proposalId, support, reason);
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

            return true;
        } catch (error) {
            console.error('Error casting vote:', error);
            throw error;
        }
    };


    // 获取提案的详细信息
    const getProposal = async (proposalId: string) => {
        try {
            const response = await fetch(`/api/proposals/${proposalId}`);
            if (!response.ok) {
                throw new Error('Failed to fetch proposal detail');
            }

            const proposal = await response.json();

            console.log("proposalbbbbbb", proposal);
            // Get on-chain data
            const state = await getProposalState(BigInt(proposal.proposalId));
            const votes = await getProposalVotes(BigInt(proposal.proposalId));

            let quorum = undefined;
            if (state === ProposalState.Active) {
                // quorum = await getProposalQuorum(blockNumber as bigint);
            }

            // Combine database and on-chain data
            return {
                id: proposal.id,
                title: proposal.title,
                description: proposal.description,
                proposer: proposal.proposer,
                status: ProposalState[state],
                startBlock: proposal.startBlock,
                endBlock: proposal.endBlock,
                ...votes,
                quorum: quorum ? formatEther(quorum) : undefined,
                // Additional data from database if needed
                createdAt: proposal.createdAt,
                shareSplitData: proposal.shareSplit,
            };
        } catch (error) {
            console.error('Error fetching proposal detail:', error);
            throw error;
        }
    };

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
                console.log("data11", data);
                setProposals(data);
            } catch (error) {
                console.error('Error fetching proposals:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchProposals();
    }, [blockNumber]); // 当区块高度更新时重新获取提案列表
    // 格式化提案数据的 useEffect
    useEffect(() => {
        const formatAndSetProposals = async () => {
            if (!proposals.length) return;

            try {
                const formatted = await Promise.all(
                    proposals.map(async (proposal) => {

                        const state = await getProposalState(proposal.proposalId);
                        console.log("state", state);
                        const votes = await getProposalVotes(proposal.proposalId);
                        console.log("votes", votes);
                        let quorum = undefined
                        if (state === ProposalState.Active) {
                            // quorum = await getProposalQuorum(blockNumber as bigint);
                        }
                        return {
                            ...proposal,
                            status: ProposalState[state],
                            ...votes,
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
    }, [proposals]);
    // 获取提案数量
    const { data: proposalCount } = useReadContract({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS,
        abi: shareGovernorAbi,
        functionName: 'proposalCount',
    });



    // 获取单个提案状态
    const getProposalState = async (proposalId: bigint) => {
        const state = await publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS,
            abi: shareGovernorAbi,
            functionName: 'state',
            args: [proposalId],
        });
        return state;
    };

    // 获取提案投票数据
    const getProposalVotes = async (proposalId: bigint) => {
        const proposal = await publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareGovernorAbi,
            functionName: 'proposals',
            args: [proposalId]
        });

        return {
            forVotes: formatEther(proposal[5]),      // forVotes 在返回数组中的第6个位置
            againstVotes: formatEther(proposal[6]),  // againstVotes 在第7个位置
            abstainVotes: formatEther(proposal[7]),  // abstainVotes 在第8个位置
        };
    };

    // 获取某个区块当前投票的法定人数 但是要注意 投票要开始的时候才能获取到
    const getProposalQuorum = async (blockNumber: bigint) => {
        const quorum = await publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS,
            abi: shareGovernorAbi,
            functionName: 'quorum',
            args: [BigInt(blockNumber)],
        });
        console.log("quorum", quorum)
        return (quorum);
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
    const checkHasVoted = async (proposalId: string, account: string) => {
        try {
            if (!account) return false;

            const hasVoted = await publicClient.readContract({
                address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
                abi: shareGovernorAbi,
                functionName: 'hasVoted',
                args: [BigInt(proposalId), account as `0x${string}`],
            });

            return hasVoted;
        } catch (error) {
            console.error('Error checking vote status:', error);
            return false;
        }
    };
    return {
        proposals: formattedProposals,
        isLoading,
        getProposalState,
        getProposalVotes,
        getProposalQuorum,
        getProposal,
        castVote,
        getVotes,
        checkHasVoted
    };
}