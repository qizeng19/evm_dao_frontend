'use client';

import { Typography } from 'antd';
import ProposalDetail from '@/components/ProposalDetail';
import styles from './page.module.css';
import { useSearchParams } from 'next/navigation';

interface ProposalPageProps {
  params: {
    slug: string[]
  };
}

export default function ProposalPage({ params }: ProposalPageProps) {

  console.log('params', params);
  const slug = params.slug;

  return (
    <div className={styles.container}>
      <ProposalDetail
        proposalId={slug[0]}
        onChainProposalId={slug[1]}
      />
    </div>
  );
}