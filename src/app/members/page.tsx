'use client';

import { Flex, Typography } from 'antd';
import WalletConnect from '@/components/WalletConnect';
import MembershipManagement from '@/components/MembershipManagement';
import styles from './page.module.css';
import { useCallback, useState } from 'react';

const { Title, Paragraph } = Typography;

export default function MembersPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleDataUpdate = useCallback(() => {
    // 通过改变 refreshTrigger 的值触发 MembershipManagement 组件重新获取数据
    setRefreshTrigger(prev => prev + 1);
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <Title level={2}>成员列表</Title>
        <Paragraph>
          查看所有已加入 DAO 的成员，了解他们的投票权和委托情况，方便进行社区管理。
        </Paragraph>
      </div>
      <Flex vertical gap={24} className={styles.content}>
        {/* <WalletConnect onDataUpdate={handleDataUpdate} /> */}
        <MembershipManagement key={refreshTrigger} />
      </Flex>
    </div>
  );
}
