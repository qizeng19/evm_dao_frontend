'use client';

import { Suspense } from 'react';
import ShareSplitProposal from '@/components/ShareSplitProposal';
import { Spin } from 'antd';

export default function ShareSplitProposalPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><Spin size="large" /></div>}>
      <ShareSplitProposal />
    </Suspense>
  );
}
