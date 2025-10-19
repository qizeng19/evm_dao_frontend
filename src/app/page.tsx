'use client'

import React from 'react';
import dynamic from 'next/dynamic';
import { Flex, Spin } from 'antd';

// 动态导入HomePage组件，避免SSR问题
const HomePage = dynamic(() => import('@/components/HomePage'), {
  loading: () => (
    <Flex justify="center" align="center" style={{ height: '100vh' }}>
      <Spin size="large" tip="加载中..." />
    </Flex>
  ),
  ssr: false
});

export default function Home() {
  return <HomePage />;
}
