import { create } from 'zustand'

interface GlobalStore {
    isFetchLoading: boolean;
    collapsed:boolean;
    setIsFetchLoading: (loading: boolean) => void;
    setCollapsed: (collapsed:boolean) => void;
    gasPrice: bigint;
    setGasPrice: (gasPrice: bigint) => void;
  }
export const useGlobalStore = create<GlobalStore>((set) => ({
    collapsed: true,
    isFetchLoading: false,   
    setCollapsed: (isCollapsed:boolean) => set((state:any) => ({ collapsed: isCollapsed })),
    setIsFetchLoading: (isFetchLoading:boolean) => set((state:any) => ({ isFetchLoading })),
    gasPrice: BigInt(0),
    setGasPrice: (gasPrice: bigint) => set((state:any) => ({ gasPrice: gasPrice})),
}))
