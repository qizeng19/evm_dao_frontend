'use client';

import ProposalList from '@/components/ProposalList';
import styles from './page.module.css';

export default function ProposalsPage() {
  return (
    <div className={styles.container}>
      <ProposalList />
    </div>
  );
}
