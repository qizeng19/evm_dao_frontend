'use client';

import { Typography, Tabs } from 'antd';
import GovernanceSettings from '@/components/GovernanceSettings';
import RoleManagement from '@/components/RoleManagement';
import { SettingOutlined, KeyOutlined } from '@ant-design/icons';
import styles from './page.module.css';

const { Title, Paragraph } = Typography;
const { TabPane } = Tabs;

export default function SettingsPage() {
  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <Title level={2}>系统设置</Title>
        <Paragraph>
          配置 DAO 的治理参数、角色权限与运营策略，确保组织在安全的制度下高效运行。
        </Paragraph>
      </div>

      <Tabs defaultActiveKey="params" className={styles.settingsTabs}>
        <TabPane 
          tab={
            <span>
              <SettingOutlined />
              参数配置
            </span>
          } 
          key="params"
        >
          <GovernanceSettings />
        </TabPane>
        
        <TabPane 
          tab={
            <span>
              <KeyOutlined />
              权限管理
            </span>
          } 
          key="roles"
        >
          <RoleManagement />
        </TabPane>
      </Tabs>
    </div>
  );
}
