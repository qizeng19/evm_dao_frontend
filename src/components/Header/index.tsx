import { MenuUnfoldOutlined } from "@ant-design/icons";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Button, Flex, notification, Spin, Tag } from "antd";
import { Header } from "antd/es/layout/layout";
import { useEffect, useRef, useState } from "react";
import { useGlobalStore } from "@/store/global";
import { useAccount, useChainId, useReadContract, useSwitchAccount, useWalletClient } from 'wagmi'
import styles from './index.module.css'
import { usePersistStore } from "@/store/persist";
import { usePathname, useRouter } from 'next/navigation';

import { useSearchParams } from "next/navigation";
function HeaderComponent() {
    const setCollapsed = useGlobalStore((state: any) => state.setCollapsed)
    const collapsed = useGlobalStore((state: any) => state.collapsed)
    const [isAuth, setIsAuth] = useState(true);
    const isFetchLoading = useGlobalStore((state: any) => state.isFetchLoading)
    const { address } = useAccount()
    const chainId = useChainId()

    const [isShowWalletModal, setIsShowWalletModal] = useState(false)
    const [isShowPayModal, setIsShowPayModal] = useState(false)
    const { wallets } = usePersistStore()
    const pathname = usePathname();
    const searchParams = useSearchParams()
    const [previousAddress, setPreviousAddress] = useState<string | null>(null);
    const [notificationApi, notificationContext] = notification.useNotification();




    const addUser = async () => {
        const referrerAddress = searchParams.get("ref")
        const res = await fetch("/api/addUser", {
            method: "POST",
            body: JSON.stringify({ walletAddress: address, referrerAddress: referrerAddress || "" }),
        })
    }
    const getPageName = (pathname: string) => {
        switch (pathname) {
            case '/home':
                return '主页';
            case '/swap':
                return '交易';
            case '/recommend':
                return '推荐';
            case '/history':
                return '历史';
            case '/setting':
                return '设置';
            default:
                return 'UNKNOWN';
        }
    };
    return (
        <>
            {notificationContext}
            <Header style={{ padding: 0, background: "transparent", width: "100%", margin: "auto", height: "6vh" }}>
                <Flex align={"center"}>
                    <Flex style={{ width: "18%" }} onClick={() => { setCollapsed(!collapsed) }}>
                        <div className={styles.homeIcon}>
                            <MenuUnfoldOutlined style={{ fontSize: 'inherit' }} />
                        </div>

                        <div className={styles.home}>{getPageName(pathname)}</div>
                    </Flex>
                    <div className={styles.auth}>
                        {
                            address
                                ? <Tag
                                    style={{ fontSize: "inherit" }}
                                    color="green"
                                    onClick={() => setIsShowWalletModal(true)}
                                >
                                    钱包{`(${wallets.filter((item: any) => item.isLock).length})`}
                                </Tag>
                                : <Tag className={styles.walletConnected} color="green" style={{ fontSize: "inherit" }}>连接钱包</Tag>
                        }
                    </div>
                    <Button type="link" onClick={() => window.open('https://qxudkf4023a.feishu.cn/docx/Utrid3tkJoCTm0xsdN0cZqKdnNb?from=from_copylink', '_blank')}>
                        教程
                    </Button>

                    <Flex flex={1} justify={"flex-end"} style={{ height: "32px" }}>
                        <ConnectButton showBalance={{ smallScreen: false, largeScreen: false }} accountStatus="avatar"></ConnectButton>
                    </Flex>

                </Flex>
            </Header>

            {
                isFetchLoading ? <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}><Spin /></div> : null
            }
        </>
    )
}

export default HeaderComponent;