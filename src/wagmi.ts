// import { http, cookieStorage, createConfig, createStorage } from 'wagmi'
// import { mainnet, polygonAmoy, sepolia } from 'wagmi/chains'
// import { coinbaseWallet, injected, walletConnect } from 'wagmi/connectors'

// export function getConfig() {
//   return createConfig({
//     chains: [mainnet, sepolia, polygonAmoy],
//     connectors: [
//       injected(),
//       coinbaseWallet(),
//       walletConnect({ projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID }),
//     ],
//     storage: createStorage({
//       storage: cookieStorage,
//     }),
//     ssr: true,
//     transports: {
//       [mainnet.id]: http(),
//       [sepolia.id]: http(),
//       [polygonAmoy.id]: http(),
//     },
//   })
// }

"use client";

import { http, cookieStorage, createConfig, createStorage } from 'wagmi'

import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import {
  // arbitrum,
  base,
  mainnet,
  optimism,
  // polygon,
  bsc,
  sepolia,
  localhost
} from 'wagmi/chains';
import { injected, walletConnect } from 'wagmi/connectors';
const customLocalhost = {
  ...localhost,
  id: 31337, // 修改为 MetaMask 中的 Chain ID
};
export const config = getDefaultConfig({
  appName: 'RainbowKit App',
  projectId: '00568b1ccd04321296c71c1073ea805a',
  transports: {
    [bsc.id]: http(),
    [mainnet.id]: http(),
    [sepolia.id]: http(),
    // [localhost.id]: http(),
    [customLocalhost.id]: http(),
  },
  chains: [
    // mainnet,
    customLocalhost,
    // polygon,
    // optimism,
    bsc,
    // base,
    // sepolia,
    ...(process.env.NEXT_PUBLIC_ENABLE_TESTNETS === 'true' ? [sepolia] : []),
  ],
  ssr: true,
  storage: createStorage({
    storage: cookieStorage,
  }),
});
// declare module 'wagmi' {
//   interface Register {
//     config: ReturnType<typeof getDefaultConfig>
//   }
// }