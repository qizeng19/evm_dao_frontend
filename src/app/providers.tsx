'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { type State, WagmiProvider, cookieToInitialState } from 'wagmi'
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { config } from '@/wagmi'
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
export function Providers(props: {
  children: ReactNode
  cookie: string;
}) {
  const [queryClient] = useState(() => new QueryClient())
  const initialState = cookieToInitialState(config, props.cookie);
  return (
    <AntdRegistry>
      <WagmiProvider config={config} {...(initialState ? { initialState } : {})}>
        <QueryClientProvider client={queryClient}>
          <RainbowKitProvider>
            {props.children}
          </RainbowKitProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </AntdRegistry>
  )
}



