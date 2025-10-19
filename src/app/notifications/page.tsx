'use client';

import { Typography, Card, List, Avatar, Tag, Button, Empty, Flex } from 'antd';
import { useRouter } from 'next/navigation';
import { useNotification } from '@/hooks/useNotification';
import { NotificationTypeColors, NotificationTypeLabels } from '@/types/notification';
import * as Icons from '@ant-design/icons';
import styles from './page.module.css';

const { Title, Text, Paragraph } = Typography;

export default function NotificationsPage() {
  const router = useRouter();
  const { notifications, markAsRead, markAllAsRead, loading } = useNotification();

  // 动态获取图标组件
  const getIconComponent = (iconName: string) => {
    const IconComponent = (Icons as any)[`${iconName.charAt(0).toUpperCase() + iconName.slice(1)}Outlined`];
    return IconComponent ? <IconComponent /> : <Icons.BellOutlined />;
  };

  // 格式化时间
  const formatTime = (date: Date) => {
    return date.toLocaleString();
  };

  return (
    <div className={styles.container}>
      <Title level={2} className={styles.pageTitle}>通知中心</Title>
      
      <Card
        className={styles.notificationsCard}
        extra={
          notifications.length > 0 && (
            <Button 
              type="primary" 
              onClick={markAllAsRead}
            >
              全部标为已读
            </Button>
          )
        }
      >
        {notifications.length === 0 ? (
          <Empty 
            image={Empty.PRESENTED_IMAGE_SIMPLE} 
            description="暂无通知" 
            style={{ padding: '40px 0' }}
          />
        ) : (
          <List
            itemLayout="horizontal"
            dataSource={notifications}
            renderItem={(item) => (
              <List.Item
                className={`${styles.notificationItem} ${!item.read ? styles.unread : ''}`}
                actions={[
                  !item.read && (
                    <Button 
                      size="small" 
                      onClick={(e) => {
                        e.stopPropagation();
                        markAsRead(item.id);
                      }}
                    >
                      标为已读
                    </Button>
                  ),
                  item.link && (
                    <Button 
                      type="link" 
                      size="small"
                      onClick={() => router.push(item.link!)}
                    >
                      查看详情
                    </Button>
                  )
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar 
                      icon={getIconComponent(item.type.split('_')[0])} 
                      style={{ backgroundColor: NotificationTypeColors[item.type] }}
                      size="large"
                    />
                  }
                  title={
                    <Flex align="center" gap={12}>
                      <Text strong={!item.read}>{item.title}</Text>
                      <Tag color={NotificationTypeColors[item.type]}>
                        {NotificationTypeLabels[item.type]}
                      </Tag>
                      {!item.read && <Tag color="red">未读</Tag>}
                    </Flex>
                  }
                  description={
                    <div>
                      <Paragraph className={styles.notificationMessage}>
                        {item.message}
                      </Paragraph>
                      <Text type="secondary" className={styles.notificationTime}>
                        {formatTime(item.timestamp)}
                      </Text>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}
