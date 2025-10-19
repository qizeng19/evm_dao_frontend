'use client';

import { Typography } from 'antd';
import InvestmentManagement from '@/components/InvestmentManagement';
import styles from './page.module.css';

const { Title } = Typography;

export default function InvestmentPage() {
  return (
    <div className={styles.container}>
      <Title level={2} className={styles.pageTitle}>DAO 投资管理</Title>
      <InvestmentManagement />
    </div>
  );
}
