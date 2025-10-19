'use client';

import { useAccount, useReadContract, useWriteContract, useBalance } from 'wagmi';
import { useEffect, useState } from 'react';
import { formatEther, parseEther, erc20Abi } from 'viem';
import { publicClient } from '@/funcs/client'; // 导入publicClient进行直接查询
import { debugContractState } from '@/funcs/debugContracts'; // 导入调试工具
import {
  AssetBalance,
  ShareDistribution,
  Transaction,
  InvestmentInfo,
  InvestmentRecord,
  TransactionType,
  TransactionStatus,
  TokenInfo
} from '@/types/treasury';
import { TREASURY_CONTRACT_ADDRESS, treasuryAbi } from '@/funcs/getAbiAndAdress';
// ERC20代币ABI



// 常用ERC20代币信息
const commonTokens: TokenInfo[] = [
  {
    address: '0x0000000000000000000000000000000000000000', // ETH
    symbol: 'ETH',
    name: 'Ethereum',
    decimals: 18,
    logo: 'https://cryptologos.cc/logos/ethereum-eth-logo.png'
  },
  {
    address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', // USDT
    symbol: 'USDT',
    name: 'Tether USD',
    decimals: 6,
    logo: 'https://cryptologos.cc/logos/tether-usdt-logo.png'
  },
  {
    address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // USDC
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    logo: 'https://cryptologos.cc/logos/usd-coin-usdc-logo.png'
  },
  {
    address: '0x6B175474E89094C44Da98b954EedeAC495271d0F', // DAI
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    decimals: 18,
    logo: 'https://cryptologos.cc/logos/multi-collateral-dai-dai-logo.png'
  }
];

export function useTreasury() {
  const { address, isConnected } = useAccount();
  const [assets, setAssets] = useState<AssetBalance[]>([]);
  const [shareDistribution, setShareDistribution] = useState<ShareDistribution>({ members: 0, treasury: 0, investors: 0 });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [investmentInfo, setInvestmentInfo] = useState<InvestmentInfo>({
    enableInvestment: false,
    minInvestAmount: 0,
    shareRatio: 0,
    supportedTokens: []
  });
  const [investmentRecords, setInvestmentRecords] = useState<InvestmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [shareTokenAddress, setShareTokenAddress] = useState<string | null>(null);

  const { writeContractAsync } = useWriteContract();

  // 获取金库持有的Share代币余额
  const { data: treasuryShareBalance } = useReadContract({
    address: shareTokenAddress as `0x${string}`,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [TREASURY_CONTRACT_ADDRESS],
    query: {
      enabled: !!shareTokenAddress
    }
  });
  console.log("treasuryShareBalance", treasuryShareBalance);
  // 获取Share代币总供应量
  const { data: shareTotalSupply } = useReadContract({
    address: shareTokenAddress as `0x${string}`,
    abi: erc20Abi,
    functionName: 'totalSupply',
    query: {
      enabled: !!shareTokenAddress
    }
  });

  console.log("treasuryShareBalance", treasuryShareBalance);
  console.log("shareTotalSupply", shareTotalSupply);
  // 获取金库ETH余额
  const { data: treasuryEthBalance } = useBalance({
    address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
  });
  console.log("treasuryEthBalance::", treasuryEthBalance)
  // 获取Share代币地址
  const { data: shareAddress } = useReadContract({
    address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
    abi: treasuryAbi,
    functionName: 'share',
  });
  // 获取Share分配比例
  const { data: shareSplitData } = useReadContract({
    address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
    abi: treasuryAbi,
    functionName: 'shareSplit',
  });
  // 获取投资设置
  const { data: investmentSettingsData } = useReadContract({
    address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
    abi: treasuryAbi,
    functionName: 'investmentSettings',
  });
  // 更新Share代币地址
  useEffect(() => {
    if (shareAddress) {
      console.log("Share contract address:", shareAddress);
      setShareTokenAddress(shareAddress as string);
    } else {
      console.log("Share address not found");
    }
  }, [shareAddress]);

  // 直接调试输出当前的shareTokenAddress
  useEffect(() => {
    console.log("Current shareTokenAddress:", shareTokenAddress);

    // 如果有shareTokenAddress，尝试直接使用publicClient查询
    const fetchShareData = async () => {
      if (shareTokenAddress) {
        try {
          // 直接查询总供应量
          const totalSupply = await publicClient.readContract({
            address: shareTokenAddress as `0x${string}`,
            abi: erc20Abi,
            functionName: 'totalSupply',
          });

          console.log("Direct query totalSupply:", totalSupply, formatEther(totalSupply as bigint));

          // 直接查询金库余额
          const treasuryBalance = await publicClient.readContract({
            address: shareTokenAddress as `0x${string}`,
            abi: erc20Abi,
            functionName: 'balanceOf',
            args: [TREASURY_CONTRACT_ADDRESS as `0x${string}`],
          });

          console.log("Direct query treasuryBalance:", treasuryBalance, formatEther(treasuryBalance as bigint));

          // 查询合约名称和符号，确认是否是正确的Share合约
          const name = await publicClient.readContract({
            address: shareTokenAddress as `0x${string}`,
            abi: erc20Abi,
            functionName: 'name',
          });

          const symbol = await publicClient.readContract({
            address: shareTokenAddress as `0x${string}`,
            abi: erc20Abi,
            functionName: 'symbol',
          });

          console.log("Share contract name:", name, "symbol:", symbol);

        } catch (error) {
          console.error("Error querying share contract directly:", error);
        }
      }
    };

    fetchShareData();
  }, [shareTokenAddress]);

  // 更新Share分配比例和实际数量
  useEffect(() => {
    if (shareSplitData && shareTotalSupply) {
      const [members, treasury, investors] = shareSplitData as [number, number, number];

      // 设置分配比例
      const totalSupplyStr = formatEther(shareTotalSupply as bigint);
      const totalSupplyNum = parseFloat(totalSupplyStr);

      setShareDistribution({
        members,
        treasury,
        investors,
        // 根据总供应量和比例计算各部分的分配数量
        totalSupply: totalSupplyStr,
        membersAmount: totalSupplyNum * (members / 100),
        treasuryAmount: totalSupplyNum * (treasury / 100),
        investorsAmount: totalSupplyNum * (investors / 100)
      });
    }
  }, [shareSplitData, shareTotalSupply]);

  // 更新投资设置
  useEffect(() => {
    if (investmentSettingsData) {
      const [
        enableInvestment,
        investThresholdInETH,
        investRatioInETH,
        investInERC20,
        investThresholdInERC20,
        investRatioInERC20
      ] = investmentSettingsData as [boolean, bigint, bigint, string[], bigint[], bigint[]];

      setInvestmentInfo({
        enableInvestment,
        minInvestAmount: Number(investThresholdInETH),
        shareRatio: Number(investRatioInETH),
        supportedTokens: investInERC20 as string[]
      });
    }
  }, [investmentSettingsData]);

  // 运行调试函数，检查合约状态
  useEffect(() => {
    debugContractState();
  }, []);

  // 获取资产和交易数据
  useEffect(() => {
    const fetchTreasuryData = async () => {
      try {
        setIsLoading(true);

        // 从区块链获取ETH余额和Share代币余额
        const assets: AssetBalance[] = [];

        // 添加ETH资产
        if (treasuryEthBalance) {
          const ethBalance = formatEther(treasuryEthBalance.value);
          // 从 CoinGecko API 获取 ETH 价格
          let ethPrice = 3000; // 默认值，如果 API 调用失败
          try {
            const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd');
            const data = await response.json();
            if (data && data.ethereum && data.ethereum.usd) {
              ethPrice = data.ethereum.usd;
              console.log('Current ETH price from CoinGecko:', ethPrice);
            }
          } catch (error) {
            console.error('Error fetching ETH price from CoinGecko:', error);
          }
          const ethValue = parseFloat(ethBalance) * ethPrice;

          assets.push({
            token: '0x0000000000000000000000000000000000000000',
            symbol: 'ETH',
            balance: ethBalance,
            value: ethValue,
            logo: 'https://cryptologos.cc/logos/ethereum-eth-logo.png'
          });
        }

        // 添加Share代币资产
        if (shareTokenAddress && shareTotalSupply) {
          const shareBalance = formatEther(treasuryShareBalance as bigint);
          const sharePrice = 1; // 模拟Share价格，实际应从价格API或合约获取
          const shareValue = parseFloat(shareBalance) * sharePrice;

          assets.push({
            token: shareTokenAddress,
            symbol: 'SHARE',
            balance: shareBalance,
            value: shareValue,
            totalSupply: shareTotalSupply ? formatEther(shareTotalSupply as bigint) : '0',
            logo: 'https://example.com/share-logo.png'
          });
        }

        // 其他ERC20代币需要单独查询，这里仍使用模拟数据
        // 实际应用中应该遍历所有支持的代币并查询余额
        // assets.push(
        //   {
        //     token: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        //     symbol: 'USDT',
        //     balance: '50000', // 模拟数据
        //     value: 50000,
        //     logo: 'https://cryptologos.cc/logos/tether-usdt-logo.png'
        //   },
        //   {
        //     token: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        //     symbol: 'USDC',
        //     balance: '30000', // 模拟数据
        //     value: 30000,
        //     logo: 'https://cryptologos.cc/logos/usd-coin-usdc-logo.png'
        //   }
        // );

        // 模拟交易历史
        const mockTransactions: Transaction[] = [
          {
            id: '1',
            hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
            type: TransactionType.Deposit,
            from: '0x1234567890123456789012345678901234567890',
            to: TREASURY_CONTRACT_ADDRESS,
            token: 'ETH',
            amount: '5.0',
            timestamp: new Date('2025-04-01'),
            status: TransactionStatus.Confirmed
          },
          {
            id: '2',
            hash: '0x2345678901abcdef2345678901abcdef2345678901abcdef2345678901abcdef',
            type: TransactionType.Investment,
            from: '0x2345678901234567890123456789012345678901',
            to: TREASURY_CONTRACT_ADDRESS,
            token: 'ETH',
            amount: '2.5',
            timestamp: new Date('2025-04-02'),
            status: TransactionStatus.Confirmed
          },
          {
            id: '3',
            hash: '0x3456789012abcdef3456789012abcdef3456789012abcdef3456789012abcdef',
            type: TransactionType.Withdrawal,
            from: TREASURY_CONTRACT_ADDRESS,
            to: '0x3456789012345678901234567890123456789012',
            token: 'USDT',
            amount: '1000',
            timestamp: new Date('2025-04-03'),
            status: TransactionStatus.Confirmed
          },
          {
            id: '4',
            hash: '0x4567890123abcdef4567890123abcdef4567890123abcdef4567890123abcdef',
            type: TransactionType.Proposal,
            from: TREASURY_CONTRACT_ADDRESS,
            to: '0x4567890123456789012345678901234567890123',
            token: 'ETH',
            amount: '1.0',
            timestamp: new Date('2025-04-04'),
            status: TransactionStatus.Confirmed
          }
        ];

        // 模拟投资记录
        const mockInvestmentRecords: InvestmentRecord[] = [
          {
            id: '1',
            investor: '0x2345678901234567890123456789012345678901',
            token: 'ETH',
            amount: '2.5',
            sharesReceived: '5000',
            timestamp: new Date('2025-04-02'),
            transactionHash: '0x2345678901abcdef2345678901abcdef2345678901abcdef2345678901abcdef'
          },
          {
            id: '2',
            investor: '0x5678901234567890123456789012345678901234',
            token: 'USDT',
            amount: '5000',
            sharesReceived: '2500',
            timestamp: new Date('2025-03-25'),
            transactionHash: '0x5678901234abcdef5678901234abcdef5678901234abcdef5678901234abcdef'
          },
          {
            id: '3',
            investor: '0x6789012345678901234567890123456789012345',
            token: 'ETH',
            amount: '1.0',
            sharesReceived: '2000',
            timestamp: new Date('2025-03-20'),
            transactionHash: '0x6789012345abcdef6789012345abcdef6789012345abcdef6789012345abcdef'
          }
        ];

        setAssets(assets);
        setTransactions(mockTransactions); // 交易历史仍使用模拟数据，实际应从区块链事件日志或后端API获取
        setInvestmentRecords(mockInvestmentRecords); // 投资记录仍使用模拟数据
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching treasury data:', error);
        setIsLoading(false);
      }
    };

    fetchTreasuryData();
  }, [treasuryEthBalance, shareTokenAddress, treasuryShareBalance, shareTotalSupply]);

  // 投资ETH
  const investETH = async (amount: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      const amountInWei = parseEther(amount);

      await writeContractAsync({
        address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
        abi: treasuryAbi,
        functionName: 'invest',
        args: [],
        value: amountInWei,
      });

      return true;
    } catch (error) {
      console.error('Error investing ETH:', error);
      throw error;
    }
  };

  // 投资ERC20代币
  const investERC20 = async (tokenAddress: string, amount: string) => {
    try {
      if (!isConnected || !address) {
        throw new Error('请先连接钱包');
      }

      // 首先需要批准金库合约使用代币
      const token = commonTokens.find(t => t.address.toLowerCase() === tokenAddress.toLowerCase());
      if (!token) throw new Error('不支持的代币');

      const decimals = token.decimals;
      const amountInSmallestUnit = BigInt(parseFloat(amount) * Math.pow(10, decimals));

      // 批准金库合约使用代币
      await writeContractAsync({
        address: tokenAddress as `0x${string}`,
        abi: erc20Abi,
        functionName: 'approve',
        args: [TREASURY_CONTRACT_ADDRESS as `0x${string}`, amountInSmallestUnit],
      });

      // 调用投资函数
      await writeContractAsync({
        address: TREASURY_CONTRACT_ADDRESS as `0x${string}`,
        abi: treasuryAbi,
        functionName: 'investInERC20',
        args: [tokenAddress as `0x${string}`],
      });

      return true;
    } catch (error) {
      console.error('Error investing ERC20:', error);
      throw error;
    }
  };

  // 获取代币信息
  const getTokenInfo = (tokenAddress: string): TokenInfo | undefined => {
    return commonTokens.find(token => token.address.toLowerCase() === tokenAddress.toLowerCase());
  };

  return {
    assets,
    shareDistribution,
    transactions,
    investmentInfo,
    investmentRecords,
    isLoading,
    investETH,
    investERC20,
    getTokenInfo,
    commonTokens
  };
}
