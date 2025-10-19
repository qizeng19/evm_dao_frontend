'use client';

import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { useEffect, useState } from 'react';
import { formatEther } from 'viem';
import { GovernanceSettings, RoleInfo, RoleType, RoleTypeLabels, RoleTypeDescriptions } from '@/types/settings';
import { publicClient } from '@/funcs/client';
import { MEMBERSHIP_CONTRACT_ADDRESS, SHARE_CONTRACT_ADDRESS, SHARE_GOVERNOR_CONTRACT_ADDRESS, shareAbi, shareGovernorAbi, TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { getGovernanceSettings } from '@/funcs/getGovernanceSettings';



// 访问控制合约ABI
const accessControlAbi = [
  {
    "inputs": [{ "internalType": "bytes32", "name": "role", "type": "bytes32" }],
    "name": "getRoleMemberCount",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "bytes32", "name": "role", "type": "bytes32" }, { "internalType": "uint256", "name": "index", "type": "uint256" }],
    "name": "getRoleMember",
    "outputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "bytes32", "name": "role", "type": "bytes32" }, { "internalType": "address", "name": "account", "type": "address" }],
    "name": "hasRole",
    "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "bytes32", "name": "role", "type": "bytes32" }, { "internalType": "address", "name": "account", "type": "address" }],
    "name": "grantRole",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "bytes32", "name": "role", "type": "bytes32" }, { "internalType": "address", "name": "account", "type": "address" }],
    "name": "revokeRole",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

// 合约地址应该从环境变量或配置中获取
const GOVERNOR_CONTRACT_ADDRESS = SHARE_GOVERNOR_CONTRACT_ADDRESS; // 替换为实际地址



// 角色ID（keccak256哈希值）
const ROLE_IDS = {
  [RoleType.PAUSER_ROLE]: '0x65d7a28e3265b37a6474929f336521b332c1681b933f6cb9f3376673440d862a',
  // [RoleType.INVITER_ROLE]: '0x639cc15674e3ab889ef8ffacb1499d6c868345f7a98e2158a7d43d23a757f8e0',
  [RoleType.MINTER_ROLE]: '0x9f2df0fed2c77648de5860a4cc508cd0818c85b8b8a1ab4ceeef8d981c8956a6',
  // [RoleType.ADMIN_ROLE]: '0x0000000000000000000000000000000000000000000000000000000000000000',
  [RoleType.EXECUTOR_ROLE]: '0xd8aa0f3194971a2a116679f7c2090f6939c8d4e01a2a8d7e41d55e5351469e63',
  [RoleType.PROPOSER_ROLE]: '0xb09aa5aeb3702cfd50b6b62bc4532604938f21248a27a1d5ca736082b6819cc1',
  [RoleType.TIMELOCK_ADMIN_ROLE]: '0x5f58e3a2316349923ce3780f8d587db2d72378aed66a8261c916544fa6846ca5'
};

// 角色与合约的映射关系
const ROLE_CONTRACT_MAPPING = {
  [RoleType.PAUSER_ROLE]: { address: SHARE_CONTRACT_ADDRESS, abi: shareAbi },
  // [RoleType.INVITER_ROLE]: MEMBERSHIP_CONTRACT_ADDRESS,
  [RoleType.MINTER_ROLE]: { address: SHARE_CONTRACT_ADDRESS, abi: shareAbi },
  // [RoleType.ADMIN_ROLE]: MEMBERSHIP_CONTRACT_ADDRESS,
  [RoleType.EXECUTOR_ROLE]: { address: TREASURY_CONTRACT_ADDRESS, abi: treasuryAbi },
  [RoleType.PROPOSER_ROLE]: { address: TREASURY_CONTRACT_ADDRESS, abi: treasuryAbi },
  [RoleType.TIMELOCK_ADMIN_ROLE]: { address: TREASURY_CONTRACT_ADDRESS, abi: treasuryAbi },
};

export function useSettings() {
  const { address, isConnected } = useAccount();

  const [governanceSettings, setGovernanceSettings] = useState<{
    votingDelay: bigint;
    votingPeriod: bigint;
    quorumNumerator: bigint;
    proposalThreshold: bigint;
  }>();
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { writeContractAsync } = useWriteContract();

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

  useEffect(() => {
    async function fetchroles() {
      const data = await fetchRoles(address)
    }

    fetchroles()
  }, [address])

  const getPauserRole = async () => {
    try {
      const memberCount = await publicClient.readContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'getRoleMemberCount',
        args: [ROLE_IDS[RoleType.PAUSER_ROLE] as `0x${string}`]
      }) as bigint;

      if (memberCount > 0) {
        const memberAddress = await publicClient.readContract({
          address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareAbi,
          functionName: 'getRoleMember',
          args: [ROLE_IDS[RoleType.PAUSER_ROLE] as `0x${string}`, BigInt(0)]
        });

        return {
          id: ROLE_IDS[RoleType.PAUSER_ROLE],
          name: RoleTypeLabels[RoleType.PAUSER_ROLE],
          description: RoleTypeDescriptions[RoleType.PAUSER_ROLE],
          members: [memberAddress as string]
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting pauser role:', error);
      return null;
    }
  };

  const getMinterRole = async () => {
    try {
      const memberCount = await publicClient.readContract({
        address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareAbi,
        functionName: 'getRoleMemberCount',
        args: [ROLE_IDS[RoleType.MINTER_ROLE] as `0x${string}`]
      }) as bigint;

      if (memberCount > 0) {
        const memberAddress = await publicClient.readContract({
          address: SHARE_CONTRACT_ADDRESS as `0x${string}`,
          abi: shareAbi,
          functionName: 'getRoleMember',
          args: [ROLE_IDS[RoleType.MINTER_ROLE] as `0x${string}`, BigInt(0)]
        });

        return {
          id: ROLE_IDS[RoleType.MINTER_ROLE],
          name: RoleTypeLabels[RoleType.MINTER_ROLE],
          description: RoleTypeDescriptions[RoleType.MINTER_ROLE],
          members: [memberAddress as string]
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting minter role:', error);
      return null;
    }
  };
  const getExecutorRole = async (accountToCheck: string) => {
    try {
      const hasRole = await publicClient.readContract({
        address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
        abi: treasuryAbi,
        functionName: 'hasRole',
        args: [ROLE_IDS[RoleType.EXECUTOR_ROLE] as `0x${string}`, accountToCheck]
      });

      if (hasRole) {
        return {
          id: ROLE_IDS[RoleType.EXECUTOR_ROLE],
          name: RoleTypeLabels[RoleType.EXECUTOR_ROLE],
          description: RoleTypeDescriptions[RoleType.EXECUTOR_ROLE],
          members: [accountToCheck]
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting executor role:', error);
      return null;
    }
  };

  const getProposerRole = async (accountToCheck: string) => {
    console.log("accountToCheck::", accountToCheck)
    try {
      const hasRole = await publicClient.readContract({
        address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
        abi: treasuryAbi,
        functionName: 'hasRole',
        args: [ROLE_IDS[RoleType.PROPOSER_ROLE] as `0x${string}`, accountToCheck]
      });


      console.log("hasRole::", hasRole)
      if (hasRole) {
        return {
          id: ROLE_IDS[RoleType.PROPOSER_ROLE],
          name: RoleTypeLabels[RoleType.PROPOSER_ROLE],
          description: RoleTypeDescriptions[RoleType.PROPOSER_ROLE],
          members: [accountToCheck]
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting proposer role:', error);
      return null;
    }
  };

  const getTimelockAdminRole = async () => {
    try {
      const memberCount = await publicClient.readContract({
        address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
        abi: treasuryAbi,
        functionName: 'getRoleMemberCount',
        args: [ROLE_IDS[RoleType.TIMELOCK_ADMIN_ROLE] as `0x${string}`]
      }) as bigint;

      if (memberCount > 0) {
        const memberAddress = await publicClient.readContract({
          address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
          abi: treasuryAbi,
          functionName: 'getRoleMember',
          args: [ROLE_IDS[RoleType.TIMELOCK_ADMIN_ROLE] as `0x${string}`, BigInt(0)]
        });

        return {
          id: ROLE_IDS[RoleType.TIMELOCK_ADMIN_ROLE],
          name: RoleTypeLabels[RoleType.TIMELOCK_ADMIN_ROLE],
          description: RoleTypeDescriptions[RoleType.TIMELOCK_ADMIN_ROLE],
          members: [memberAddress as string]
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting timelock admin role:', error);
      return null;
    }
  };
  // 修改 fetchRoles 函数
  const fetchRoles = async (accountToCheck: any) => {
    try {
      const rolesInfo: RoleInfo[] = [];

      // 并行获取所有角色信息
      const [pauserRole, minterRole, executorRole, proposerRole,] = await Promise.all([
        getPauserRole(),
        getMinterRole(),
        getExecutorRole(accountToCheck),
        getProposerRole(accountToCheck),
        // getTimelockAdminRole()
      ]);

      // 过滤掉 null 值并添加到角色列表
      [pauserRole, minterRole, executorRole, proposerRole,]
        .filter(role => role !== null)
        .forEach(role => rolesInfo.push(role as RoleInfo));

      console.log("rolesInfo:", rolesInfo);
      setRoles(rolesInfo);

    } catch (error) {
      console.error('Error fetching roles:', error);
    }
  };

  // 更新投票延迟
  const updateVotingDelay = async (newVotingDelay: number) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      await writeContractAsync({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'setVotingDelay',
        args: [BigInt(newVotingDelay)],
      });

      setGovernanceSettings(prev => ({ ...prev, votingDelay: newVotingDelay }));
      return true;
    } catch (error) {
      console.error('Error updating voting delay:', error);
      throw error;
    }
  };

  // 更新投票周期
  const updateVotingPeriod = async (newVotingPeriod: number) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      await writeContractAsync({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'setVotingPeriod',
        args: [BigInt(newVotingPeriod)],
      });

      setGovernanceSettings(prev => ({ ...prev, votingPeriod: newVotingPeriod }));
      return true;
    } catch (error) {
      console.error('Error updating voting period:', error);
      throw error;
    }
  };

  // 更新法定人数
  const updateQuorumNumerator = async (newQuorumNumerator: number) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      await writeContractAsync({
        address: SHARE_GOVERNOR_CONTRACT_ADDRESS as `0x${string}`,
        abi: shareGovernorAbi,
        functionName: 'updateQuorumNumerator',
        args: [BigInt(newQuorumNumerator)],
      });

      setGovernanceSettings(prev => ({ ...prev, quorumNumerator: newQuorumNumerator }));
      return true;
    } catch (error) {
      console.error('Error updating quorum numerator:', error);
      throw error;
    }
  };

  // 授予角色
  const grantRole = async (roleType: RoleType, account: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      const roleId = ROLE_IDS[roleType];
      const contractAddress = ROLE_CONTRACT_MAPPING[roleType];

      await writeContractAsync({
        address: contractAddress as `0x${string}`,
        abi: accessControlAbi,
        functionName: 'grantRole',
        args: [roleId as `0x${string}`, account as `0x${string}`],
      });

      // 更新本地角色列表
      setRoles(prevRoles =>
        prevRoles.map(role =>
          role.id === roleId
            ? { ...role, members: [...role.members, account] }
            : role
        )
      );

      return true;
    } catch (error) {
      console.error('Error granting role:', error);
      throw error;
    }
  };

  // 撤销角色
  const revokeRole = async (roleType: RoleType, account: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      const roleId = ROLE_IDS[roleType];
      const contractAddress = ROLE_CONTRACT_MAPPING[roleType];

      await writeContractAsync({
        address: contractAddress as `0x${string}`,
        abi: accessControlAbi,
        functionName: 'revokeRole',
        args: [roleId as `0x${string}`, account as `0x${string}`],
      });

      // 更新本地角色列表
      setRoles(prevRoles =>
        prevRoles.map(role =>
          role.id === roleId
            ? { ...role, members: role.members.filter(member => member !== account) }
            : role
        )
      );

      return true;
    } catch (error) {
      console.error('Error revoking role:', error);
      throw error;
    }
  };

  // 检查是否有角色
  const hasRole = async (roleType: RoleType, account: string) => {
    try {
      if (!account) return false;

      const roleId = ROLE_IDS[roleType];
      const contractAddress = ROLE_CONTRACT_MAPPING[roleType];

      const hasRole = await publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi: accessControlAbi,
        functionName: 'hasRole',
        args: [roleId as `0x${string}`, account as `0x${string}`],
      });

      return hasRole;
    } catch (error) {
      console.error('Error checking role:', error);
      return false;
    }
  };
  const getShareSplit = async () => {
    try {
      const [members, investors, market, reserved] = await publicClient.readContract({
        address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
        abi: treasuryAbi,
        functionName: 'shareSplit',
      });

      return {
        members,
        investors,
        market,
        reserved,
      };
    } catch (error) {
      console.error('Error getting share split:', error);
      return null;
    }
  };
  return {
    governanceSettings,
    roles,
    isLoading,
    updateVotingDelay,
    updateVotingPeriod,
    updateQuorumNumerator,
    grantRole,
    revokeRole,
    hasRole,
    getShareSplit,
    fetchRoles,
  };
}
