'use client';

import { Typography } from 'antd';
import CreateProposal from '@/components/CreateProposal';
import styles from './page.module.css';

const { Title } = Typography;

export default function CreateProposalPage() {
  return (
    <div className={styles.container}>
      <CreateProposal />
    </div>
  );
}
