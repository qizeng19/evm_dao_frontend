import type { Address, PublicClient, WalletClient } from 'viem';
import { erc20Abi } from 'viem';

// ERC20 代币的基本 ABI
const TOKEN_ABI = [
    {
        "inputs": [],
        "name": "decimals",
        "outputs": [{ "internalType": "uint8", "name": "", "type": "uint8" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "spender", "type": "address" },
            { "internalType": "uint256", "name": "amount", "type": "uint256" }
        ],
        "name": "approve",
        "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
        "stateMutability": "nonpayable",
        "type": "function"
    }
] as const;

// 获取代币小数位数
export async function getTokenDecimals(
    publicClient: PublicClient,
    tokenAddress: Address
): Promise<number> {
    try {
        const decimals = await publicClient.readContract({
            address: tokenAddress,
            abi: TOKEN_ABI,
            functionName: 'decimals',
        }) as number | undefined;

        return decimals ?? 18; // 默认返回18，因为大多数ERC20代币使用18位小数
    } catch (error) {
        console.error('Failed to fetch token decimals:', error);
        return 18;
    }
}

// 批准代币使用额度
export async function approveToken(
    walletClient: WalletClient,
    publicClient: PublicClient,
    account: Address,
    tokenAddress: Address,
    amount: bigint,
    spenderAddress: Address // Treasury合约地址
): Promise<boolean> {
    try {
        const hash = await walletClient.writeContract({
            account,
            address: tokenAddress,
            abi: TOKEN_ABI,
            functionName: 'approve',
            args: [spenderAddress, amount],
        });

        await publicClient.waitForTransactionReceipt({
            hash,
            chainId: walletClient.chain?.id,
        });
        return true;
    } catch (error) {
        console.error('Token approval failed:', error);
        return false;
    }
}

// 获取代币余额
export async function getTokenBalance(
    publicClient: PublicClient,
    tokenAddress: Address,
    ownerAddress: Address
): Promise<bigint> {
    try {
        const balance = await publicClient.readContract({
            address: tokenAddress,
            abi: erc20Abi,
            functionName: 'balanceOf',
            args: [ownerAddress],
        }) as bigint | undefined;

        return balance ?? 0n; // 默认返回0
    } catch (error) {
        console.error('Failed to fetch token balance:', error);
        return 0n;
    }
}
