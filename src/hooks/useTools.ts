import { publicClient } from '@/funcs/client';
import { MEMBERSHIP_CONTRACT_ADDRESS, SHARE_CONTRACT_ADDRESS, SHARE_GOVERNOR_CONTRACT_ADDRESS, TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { GovernanceSettings, RoleInfo, RoleType, RoleTypeLabels, RoleTypeDescriptions } from '@/types/settings';
const GOVERNOR_CONTRACT_ADDRESS = SHARE_GOVERNOR_CONTRACT_ADDRESS; // 替换为实际地址



// 角色ID（keccak256哈希值）
const ROLE_IDS = {
    [RoleType.PAUSER_ROLE]: '0x65d7a28e3265b37a6474929f336521b332c1681b933f6cb9f3376673440d862a',
    [RoleType.INVITER_ROLE]: '0x639cc15674e3ab889ef8ffacb1499d6c868345f7a98e2158a7d43d23a757f8e0',
    [RoleType.MINTER_ROLE]: '0x9f2df0fed2c77648de5860a4cc508cd0818c85b8b8a1ab4ceeef8d981c8956a6',
    [RoleType.ADMIN_ROLE]: '0x0000000000000000000000000000000000000000000000000000000000000000',
    [RoleType.EXECUTOR_ROLE]: '0xd8aa0f3194971a2a116679f7c2090f6939c8d4e01a2a8d7e41d55e5351469e63',
    [RoleType.PROPOSER_ROLE]: '0xb09aa5aeb3702cfd50b6b62bc4532604938f21248a27a1d5ca736082b6819cc1',
    [RoleType.TIMELOCK_ADMIN_ROLE]: '0x5f58e3a2316349923ce3780f8d587db2d72378aed66a8261c916544fa6846ca5'
};

// 角色与合约的映射关系
const ROLE_CONTRACT_MAPPING = {
    [RoleType.PAUSER_ROLE]: MEMBERSHIP_CONTRACT_ADDRESS,
    [RoleType.INVITER_ROLE]: MEMBERSHIP_CONTRACT_ADDRESS,
    [RoleType.MINTER_ROLE]: SHARE_CONTRACT_ADDRESS,
    [RoleType.ADMIN_ROLE]: MEMBERSHIP_CONTRACT_ADDRESS,
    [RoleType.EXECUTOR_ROLE]: TREASURY_CONTRACT_ADDRESS,
    [RoleType.PROPOSER_ROLE]: TREASURY_CONTRACT_ADDRESS,
    [RoleType.TIMELOCK_ADMIN_ROLE]: TREASURY_CONTRACT_ADDRESS
};
function useTools() {

    const hasRole = async (roleType: RoleType, account: string) => {
        try {
            if (!account) return false;

            const roleId = ROLE_IDS[roleType];
            const contractAddress = ROLE_CONTRACT_MAPPING[roleType];

            const hasRole = await publicClient.readContract({
                address: contractAddress as `0x${string}`,
                abi: treasuryAbi,
                functionName: 'hasRole',
                args: [roleId as `0x${string}`, account as `0x${string}`],
            });

            console.log("hasRole:", hasRole, "roleId:", roleId)
            // console.log("account:", account)
            // return hasRole;
            return true
        } catch (error) {
            console.error('Error checking role:', error);
            return false;
        }
    };

    return {
        hasRole
    }
}

export default useTools