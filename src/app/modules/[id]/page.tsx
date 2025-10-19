'use client';

import { Typography } from 'antd';
import ModuleOperation from '@/components/ModuleOperation';
import styles from './page.module.css';

interface ModulePageProps {
  params: {
    id: string;
  };
}

export default function ModulePage({ params }: ModulePageProps) {
  return (
    <div className={styles.container}>
      <ModuleOperation moduleId={params.id} />
    </div>
  );
}
