import { publicClient } from "./client";
import { SHARE_GOVERNOR_CONTRACT_ADDRESS, shareGovernorAbi } from "./getAbiAndAdress";

export const getGovernanceSettings = async () => {
    const [votingDelay, votingPeriod, quorumNumerator, proposalThreshold] = await Promise.all([
        // 获取投票延迟
        publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareGovernorAbi,
            functionName: 'votingDelay',
        }),

        // 获取投票期限
        publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareGovernorAbi,
            functionName: 'votingPeriod',
        }),

        // 获取法定人数比例
        publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareGovernorAbi,
            functionName: 'quorumNumerator',
        }),

        // 获取提案阈值
        publicClient.readContract({
            address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
            abi: shareGovernorAbi,
            functionName: 'proposalThreshold',
        }),
    ]);

    return {
        votingDelay,
        votingPeriod,
        quorumNumerator,
        proposalThreshold,
    } as {
        votingDelay: bigint;
        votingPeriod: bigint;
        quorumNumerator: bigint;
        proposalThreshold: bigint;
    };
};