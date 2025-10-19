'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAccount } from 'wagmi';
import { NotificationItem, NotificationType } from '@/types/notification';

export function useNotification() {
  const { address, isConnected } = useAccount();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // 获取通知列表
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!isConnected || !address) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        // 在实际应用中，应该从API或事件日志获取通知
        // 这里使用模拟数据
        const mockNotifications: NotificationItem[] = [
          {
            id: '1',
            type: NotificationType.ProposalCreated,
            title: '新提案已创建',
            message: '提案 "增加社区基金" 已被创建，等待投票开始。',
            timestamp: new Date(Date.now() - 3600000), // 1小时前
            read: false,
            link: '/proposals/1',
            relatedId: '1'
          },
          {
            id: '2',
            type: NotificationType.VotingStarted,
            title: '投票已开始',
            message: '提案 "更新治理参数" 的投票已开始，将持续7天。',
            timestamp: new Date(Date.now() - 86400000), // 1天前
            read: true,
            link: '/proposals/2',
            relatedId: '2'
          },
          {
            id: '3',
            type: NotificationType.VotingEnded,
            title: '投票已结束',
            message: '提案 "添加新的模块" 的投票已结束，结果：未通过。',
            timestamp: new Date(Date.now() - 172800000), // 2天前
            read: false,
            link: '/proposals/3',
            relatedId: '3'
          },
          {
            id: '4',
            type: NotificationType.ProposalExecuted,
            title: '提案已执行',
            message: '提案 "更新治理参数" 已成功执行。',
            timestamp: new Date(Date.now() - 259200000), // 3天前
            read: true,
            link: '/proposals/2',
            relatedId: '2'
          },
          {
            id: '5',
            type: NotificationType.NewMember,
            title: '新成员加入',
            message: '地址 0x1234...5678 已加入DAO。',
            timestamp: new Date(Date.now() - 345600000), // 4天前
            read: false,
            link: '/members',
            relatedId: ''
          },
          {
            id: '6',
            type: NotificationType.AssetChange,
            title: '资产变动',
            message: 'DAO金库收到了10 ETH的存款。',
            timestamp: new Date(Date.now() - 432000000), // 5天前
            read: true,
            link: '/treasury',
            relatedId: ''
          },
          {
            id: '7',
            type: NotificationType.RoleGranted,
            title: '角色授予',
            message: '您被授予了INVITER_ROLE角色。',
            timestamp: new Date(Date.now() - 518400000), // 6天前
            read: false,
            link: '/settings',
            relatedId: ''
          }
        ];
        
        setNotifications(mockNotifications);
        
        // 计算未读通知数量
        const unread = mockNotifications.filter(n => !n.read).length;
        setUnreadCount(unread);
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching notifications:', error);
        setLoading(false);
      }
    };

    fetchNotifications();
    
    // 设置轮询，每分钟检查一次新通知
    const intervalId = setInterval(fetchNotifications, 60000);
    
    return () => clearInterval(intervalId);
  }, [address, isConnected]);

  // 标记通知为已读
  const markAsRead = useCallback((notificationId: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, read: true } 
          : notification
      )
    );
    
    // 更新未读计数
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  // 标记所有通知为已读
  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
    
    // 重置未读计数
    setUnreadCount(0);
  }, []);

  // 添加新通知（通常由事件触发）
  const addNotification = useCallback((notification: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: NotificationItem = {
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false,
      ...notification
    };
    
    setNotifications(prev => [newNotification, ...prev]);
    setUnreadCount(prev => prev + 1);
    
    // 可以在这里添加桌面通知
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/logo.png'
      });
    }
  }, []);

  // 请求通知权限
  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }, []);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    addNotification,
    requestNotificationPermission
  };
}
