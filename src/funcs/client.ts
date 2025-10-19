import { createPublicClient, createWalletClient, http, type WalletClient } from 'viem'
import { hardhat } from 'viem/chains'

export const publicClient = createPublicClient({
    chain: {
        ...hardhat,
        id: 31337,
        name: 'Hardhat',
        network: 'localhost',
        rpcUrls: {
            default: {
                http: ['http://127.0.0.1:8545'],
            },
            public: {
                http: ['http://127.0.0.1:8545'],
            },
        },
    },
    transport: http()
})

let _walletClient: WalletClient | null = null

export async function walletClient(account?: string, chainId?: number) {
    if (!_walletClient) {
        _walletClient = createWalletClient({
            chain: {
                ...hardhat,
                id: 31337,
                name: 'Hardhat',
                network: 'localhost',
                rpcUrls: {
                    default: {
                        http: ['http://127.0.0.1:8545'],
                    },
                    public: {
                        http: ['http://127.0.0.1:8545'],
                    },
                },
            },
            account: account as `0x${string}`,
            transport: chainId === 31337 ? http("http://127.0.0.1:8545") : http()
        })
    }


    return _walletClient
}

