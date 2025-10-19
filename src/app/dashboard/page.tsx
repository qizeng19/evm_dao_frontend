'use client';

import { Typography } from 'antd';
import Dashboard from '@/components/Dashboard';
import styles from './page.module.css';

const { Title } = Typography;

export default function DashboardPage() {
  return (
    <div className={styles.container}>
      <Title level={2} className={styles.pageTitle}>DAO 数据看板</Title>
      <Dashboard />
    </div>
  );
}
