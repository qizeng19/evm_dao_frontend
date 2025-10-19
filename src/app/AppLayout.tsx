'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button, Typography } from 'antd';
import { MenuOutlined } from '@ant-design/icons';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import NotificationSystem from '@/components/NotificationSystem';
import styles from './AppLayout.module.css';

const { Text } = Typography;

interface AppLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { address, isConnected } = useAccount();

  const [isMobile, setIsMobile] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(false);

  const navItems: NavItem[] = useMemo(
    () => [
      { label: '首页', href: '/' },
      { label: '提案', href: '/proposals' },
      { label: '成员', href: '/members' },
      { label: '金库', href: '/treasury' },
      { label: '系统设置', href: '/settings' },
      { label: '我的页面', href: '/me' },
    ],
    [],
  );

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!isConnected && pathname !== '/login') {
      router.push('/login');
    }
  }, [isConnected, pathname, router]);

  useEffect(() => {
    setIsNavOpen(false);
  }, [pathname]);

  if (pathname === '/login') {
    return children;
  }

  return (
    <div className={styles.layout}>
      <header className={styles.navbar}>
        <div className={styles.brand} onClick={() => router.push('/')}>
          <span className={styles.brandAccent}>DAO</span> 组织
        </div>

        <nav className={`${styles.navLinks} ${isNavOpen ? styles.navLinksOpen : ''}`}>
          {navItems.map((item) => {
            const isRoot = item.href === '/';
            const isActive = isRoot
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.navActions}>
          <NotificationSystem />
          {isConnected && (
            <Text className={styles.addressText}>
              {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : ''}
            </Text>
          )}
          <ConnectButton chainStatus="icon" showBalance={false} />
        </div>

        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            className={styles.mobileToggle}
            onClick={() => setIsNavOpen((prev) => !prev)}
          />
        )}
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
