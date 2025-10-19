import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { headers } from 'next/headers'
import { type ReactNode } from 'react'
// import { cookieToInitialState } from 'wagmi'
import type { Viewport } from 'next';
// import { config } from '../wagmi'
import { Providers } from './providers'
import Head from 'next/head'
import dynamic from 'next/dynamic'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DAO管理系统',
  description: '去中心化自治组织管理系统',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  minimumScale: 1,
  userScalable: false,
};
// 动态导入AppLayout组件，避免SSR问题
const AppLayout = dynamic(() => import('./AppLayout'), { ssr: false });

export default function RootLayout(props: { children: ReactNode }) {
  // const initialState = cookieToInitialState(
  //   config,
  //   headers().get('cookie'),
  // )

  return (
    <html lang="zh-CN">
      <Head>
        <link rel="icon" href="./favicon.ico" />
      </Head>
      <body className={inter.className}>
        <Providers cookie={headers().get('cookie') as string}>
          <AppLayout>
            {props.children}
          </AppLayout>
        </Providers>
      </body>
    </html>
  )
}
