import abiObj from "@/contracts/localhost.json";
// 金库合约ABI
const treasuryAbi = abiObj[31337][0].contracts.Treasury.abi;
const shareAbi = abiObj[31337][0].contracts.Share.abi;
const membershipAbi = abiObj[31337][0].contracts.Membership.abi;
const membershipGovernorAbi = abiObj[31337][0].contracts.MembershipGovernor.abi;
const shareGovernorAbi = abiObj[31337][0].contracts.ShareGovernor.abi;
const payrollAbi = abiObj[31337][0].contracts.Payroll.abi;


// 合约地址应该从环境变量或配置中获取
const TREASURY_CONTRACT_ADDRESS = abiObj[31337][0].contracts.Treasury.address as `0x${string}`; 
const SHARE_CONTRACT_ADDRESS = abiObj[31337][0].contracts.Share.address as `0x${string}`;
const MEMBERSHIP_CONTRACT_ADDRESS = abiObj[31337][0].contracts.Membership.address as `0x${string}`;
const MEMBERSHIP_GOVERNOR_CONTRACT_ADDRESS = abiObj[31337][0].contracts.MembershipGovernor.address as `0x${string}`;
const SHARE_GOVERNOR_CONTRACT_ADDRESS = abiObj[31337][0].contracts.ShareGovernor.address as `0x${string}`;
const PAYROLL_CONTRACT_ADDRESS = abiObj[31337][0].contracts.Payroll.address as `0x${string}`;



export { treasuryAbi, TREASURY_CONTRACT_ADDRESS, shareAbi, SHARE_CONTRACT_ADDRESS, membershipAbi, MEMBERSHIP_CONTRACT_ADDRESS, membershipGovernorAbi, MEMBERSHIP_GOVERNOR_CONTRACT_ADDRESS, shareGovernorAbi, SHARE_GOVERNOR_CONTRACT_ADDRESS, payrollAbi, PAYROLL_CONTRACT_ADDRESS };
