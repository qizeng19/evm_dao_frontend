import { BatchSwapManager } from '@/hooks/sendSwap';
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface Token {
  // 根据您的实际 Token 结构定义属性
  address: string;
  symbol: string;
  decimals: number;
  // 其他可能的属性...
}

interface Wallet {
  key: string
  address: string
  balance: string
  privatekey: string
  isLock: boolean
}

interface PersistState {
  
  bears: number
  addABear: () => void
  wallets: Wallet[]
  setWallets: (wallets: any[]) => void
  cacheAddress:  any
  setCacheAddress: any
  /**
   * swap 可选择的token包括新增的token
   */
  tokensOfChain: {
    [chainId: string]: Token[]
  }
  setTokensOfChain: (chainId: string, tokenList: Token[]) => void
}

export const LOCALSTORAGE_KEY = 'fr-storage'

export const usePersistStore = create<PersistState>()(
  persist(
    (set:any, get:any) => ({
      cacheAddress: {},
      setCacheAddress: (address: string, data: { factoryAddress?: string, pairAddress?: string }) => set({ cacheAddress: { ...(get().cacheAddress || {}), [address]: { ...(get().cacheAddress[address] || {}), ...data } } }),
      bears: 0,
      addABear: () => set({ bears: get().bears + 1 }),
      wallets: [] as Wallet[],
      setWallets: (wallets: any[]) => set({ wallets }),
      tokensOfChain: {},
      setTokensOfChain: (chainId: string, tokenList: Token[]) => set({ tokensOfChain: { ...(get().tokensOfChain || {}), [chainId]: tokenList } }),
      
    }),
    {
      name: LOCALSTORAGE_KEY, // 存储项的名称（必须唯一）
      storage: createJSONStorage(() => localStorage), // （可选）默认使用 'localStorage'
      partialize: (state) => {
        return {
          cacheAddress: state.cacheAddress,
          tokensOfChain: state.tokensOfChain,
          wallets: state.wallets,
        }
      },
    }
  )
)