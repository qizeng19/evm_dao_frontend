'use client';

import { useState, useEffect } from 'react';
import { Badge, Dropdown, List, Avatar, Typography, Button, Tooltip, Empty, Flex, Divider, notification } from 'antd';
import { BellOutlined, CheckOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { NotificationItem, NotificationTypeLabels, NotificationTypeColors } from '@/types/notification';
import { useNotification } from '@/hooks/useNotification';
import * as Icons from '@ant-design/icons';
import styles from './index.module.css';

const { Text, Paragraph } = Typography;

export default function NotificationSystem() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, requestNotificationPermission } = useNotification();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [permissionRequested, setPermissionRequested] = useState(false);

  // 请求通知权限
  useEffect(() => {
    const requestPermission = async () => {
      if (!permissionRequested && 'Notification' in window && Notification.permission !== 'granted') {
        const granted = await requestNotificationPermission();
        setPermissionRequested(true);
        
        if (granted) {
          notification.success({
            message: '通知权限已启用',
            description: '您将收到DAO重要事件的通知提醒。',
            placement: 'bottomRight'
          });
        }
      }
    };
    
    if (isConnected) {
      requestPermission();
    }
  }, [isConnected, permissionRequested, requestNotificationPermission]);

  // 处理通知点击
  const handleNotificationClick = (item: NotificationItem) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    
    if (item.link) {
      router.push(item.link);
    }
    
    setDropdownOpen(false);
  };

  // 动态获取图标组件
  const getIconComponent = (iconName: string) => {
    const IconComponent = (Icons as any)[`${iconName.charAt(0).toUpperCase() + iconName.slice(1)}Outlined`];
    return IconComponent ? <IconComponent /> : <BellOutlined />;
  };

  // 格式化时间
  const formatTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    
    if (diffDay > 0) {
      return `${diffDay}天前`;
    } else if (diffHour > 0) {
      return `${diffHour}小时前`;
    } else if (diffMin > 0) {
      return `${diffMin}分钟前`;
    } else {
      return '刚刚';
    }
  };

  // 下拉菜单内容
  const dropdownContent = (
    <div className={styles.notificationDropdown}>
      <div className={styles.notificationHeader}>
        <Text strong>通知</Text>
        {unreadCount > 0 && (
          <Button 
            type="link" 
            size="small" 
            icon={<CheckOutlined />}
            onClick={(e) => {
              e.stopPropagation();
              markAllAsRead();
            }}
          >
            全部标为已读
          </Button>
        )}
      </div>
      
      <Divider style={{ margin: '8px 0' }} />
      
      {notifications.length === 0 ? (
        <Empty 
          image={Empty.PRESENTED_IMAGE_SIMPLE} 
          description="暂无通知" 
          style={{ padding: '20px 0' }}
        />
      ) : (
        <List
          className={styles.notificationList}
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              className={`${styles.notificationItem} ${!item.read ? styles.unread : ''}`}
              onClick={() => handleNotificationClick(item)}
            >
              <List.Item.Meta
                avatar={
                  <Avatar 
                    icon={getIconComponent(item.type.split('_')[0])} 
                    style={{ backgroundColor: NotificationTypeColors[item.type] }}
                  />
                }
                title={
                  <Flex justify="space-between" align="center">
                    <Text strong={!item.read}>{item.title}</Text>
                    <Text type="secondary" className={styles.notificationTime}>
                      {formatTime(item.timestamp)}
                    </Text>
                  </Flex>
                }
                description={
                  <Paragraph ellipsis={{ rows: 2 }} className={styles.notificationMessage}>
                    {item.message}
                  </Paragraph>
                }
              />
            </List.Item>
          )}
        />
      )}
      
      <Divider style={{ margin: '8px 0' }} />
      
      <div className={styles.notificationFooter}>
        <Button 
          type="link" 
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            router.push('/notifications');
            setDropdownOpen(false);
          }}
        >
          查看全部
        </Button>
      </div>
    </div>
  );

  return (
    <Dropdown
      overlay={dropdownContent}
      trigger={['click']}
      open={dropdownOpen}
      onOpenChange={setDropdownOpen}
      placement="bottomRight"
      arrow
    >
      <div className={styles.notificationBell} onClick={(e) => e.stopPropagation()}>
        <Badge count={unreadCount} size="small">
          <Tooltip title="通知">
            <Button 
              type="text" 
              shape="circle" 
              icon={<BellOutlined />} 
              size="large"
              className={styles.bellButton}
            />
          </Tooltip>
        </Badge>
      </div>
    </Dropdown>
  );
}
