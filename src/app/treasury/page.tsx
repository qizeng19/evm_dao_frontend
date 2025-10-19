'use client';

import { Typography } from 'antd';
import TreasuryOverview from '@/components/TreasuryOverview';
import styles from './page.module.css';

const { Title, Paragraph } = Typography;

export default function TreasuryPage() {
  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <Title level={2}>金库管理</Title>
        <Paragraph>
          追踪 DAO 的资金流向与资产组合，进行收益分配与支出审批，保障金库安全高效运作。
        </Paragraph>
      </div>
      <TreasuryOverview />
    </div>
  );
}
