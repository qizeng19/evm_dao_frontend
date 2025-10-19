'use client';

import { Typography } from 'antd';
import ModuleList from '@/components/ModuleList';
import styles from './page.module.css';

const { Title } = Typography;

export default function ModulesPage() {
  return (
    <div className={styles.container}>
      <Title level={2} className={styles.pageTitle}>DAO 模块管理</Title>
      <ModuleList />
    </div>
  );
}
