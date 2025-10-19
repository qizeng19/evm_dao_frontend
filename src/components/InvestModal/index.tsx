import { approveToken, getTokenDecimals } from '@/funcs/erc20';
import { TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
import { Modal, Form, InputNumber, Typography, Select, message } from 'antd';
import { useState } from 'react';
import { parseEther, parseUnits, formatUnits } from 'viem';
import { useAccount, usePublicClient, useWalletClient } from 'wagmi';

interface InvestModalProps {
    open: boolean;
    onClose: () => void;
    minInvestAmount: bigint;
    investRatio: bigint;
    supportedTokens: `0x${string}`[];
    tokenThresholds: bigint[];
    tokenRatios: bigint[];
}

export function InvestModal({
    open,
    onClose,
    minInvestAmount,
    investRatio,
    supportedTokens,
    tokenThresholds,
    tokenRatios
}: InvestModalProps) {
    const [form] = Form.useForm();
    const { address } = useAccount();
    const publicClient = usePublicClient();
    const { data: walletClient } = useWalletClient();
    const [messageApi, contextHolder] = message.useMessage();
    const [selectedToken, setSelectedToken] = useState<'ETH' | `0x${string}`>('ETH');

    const handleInvest = async (values: { amount: number }) => {
        try {
            if (!walletClient || !publicClient || !address) {
                messageApi.error('请先连接钱包');
                return;
            }

            const account = address as `0x${string}`;

            if (selectedToken === 'ETH') {
                const ethAmount = parseEther(values.amount.toString());

                if (ethAmount < minInvestAmount) {
                    messageApi.error(`投资金额不能小于 ${formatUnits(minInvestAmount, 18)} ETH`);
                    return;
                }

                const hash = await walletClient.writeContract({
                    account,
                    address: TREASURY_CONTRACT_ADDRESS,
                    abi: treasuryAbi,
                    functionName: 'invest',
                    value: ethAmount,
                });

                await publicClient.waitForTransactionReceipt({
                    hash,
                    chainId: walletClient.chain?.id,
                });
            } else {
                const tokenIndex = supportedTokens.indexOf(selectedToken);
                if (tokenIndex === -1) {
                    messageApi.error('不支持的代币');
                    return;
                }

                const tokenDecimals = await getTokenDecimals(publicClient, selectedToken);
                const tokenAmount = parseUnits(values.amount.toString(), tokenDecimals);

                if (tokenAmount < (tokenThresholds[tokenIndex] ?? BigInt(0))) {
                    messageApi.error(`投资金额不能小于最低要求`);
                    return;
                }

                // First approve
                const approved = await approveToken(
                    walletClient,
                    publicClient,
                    account,
                    selectedToken,
                    tokenAmount,
                    TREASURY_CONTRACT_ADDRESS
                );

                if (!approved) {
                    messageApi.error('授权代币失败，请重试');
                    return;
                }

                // Then invest
                const hash = await walletClient.writeContract({
                    account,
                    address: TREASURY_CONTRACT_ADDRESS,
                    abi: treasuryAbi,
                    functionName: 'investInERC20',
                    args: [selectedToken],
                });

                await publicClient.waitForTransactionReceipt({
                    hash,
                    chainId: walletClient.chain?.id,
                });
            }

            messageApi.success('投资成功！');
            onClose();
        } catch (error) {
            console.error('Investment failed:', error);
            messageApi.error(
                error instanceof Error ? `投资失败：${error.message}` : '投资失败，请重试'
            );
        }
    };

    return (
        <>
            {contextHolder}
            <Modal
                title="加入 DAO"
                open={open}
                onCancel={onClose}
                onOk={form.submit}
            >
                <Form form={form} onFinish={handleInvest} layout="vertical">
                    <Form.Item label="投资代币" name="token">
                        <Select
                            defaultValue="ETH"
                            onChange={setSelectedToken}
                            options={[
                                { label: 'ETH', value: 'ETH' },
                                ...supportedTokens.map(token => ({
                                    label: token,
                                    value: token,
                                }))
                            ]}
                        />
                    </Form.Item>

                    <Form.Item
                        label="投资金额"
                        name="amount"
                        rules={[{ required: true, message: '请输入投资金额' }]}
                    >
                        <InputNumber
                            min={
                                selectedToken === 'ETH'
                                    ? Number(formatUnits(minInvestAmount, 18))
                                    : Number(
                                        formatUnits(
                                            tokenThresholds[supportedTokens.indexOf(selectedToken)] ?? BigInt(0),
                                            18
                                        )
                                    )
                            }
                            step={0.1}
                            style={{ width: '100%' }}
                        />
                    </Form.Item>

                    <Typography.Text>
                        当前兑换比例: 1:{selectedToken === 'ETH'
                            ? Number(investRatio)
                            : Number(tokenRatios[supportedTokens.indexOf(selectedToken)])
                        } (投资:Share)
                    </Typography.Text>
                </Form>
            </Modal>
        </>
    );
}
