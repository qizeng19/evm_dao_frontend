import { Address } from "viem";

export enum ChainsToID {
  BSC = 56,
  Ethereum = 1,
  Base = 8453,
  Sepolia = 11155111,
  Localhost = 31337,
}

export interface Token {
  // 根据您的实际 Token 结构定义属性
  address: string;
  symbol: string;
  decimals: number;
  hasPair?: boolean;
  // 其他可能的属性...
}

export const SwapType: any = {
  [ChainsToID.BSC]: [{ key: "pancakeV2", label: "PancakeV2" }],
  [ChainsToID.Ethereum]: [
    { key: "uniswapV2", label: "UniswapV2" },
    // { key: "uniswapV3", label: "UniswapV3" },
  ],
  [ChainsToID.Base]: [
    { key: "uniswapV2", label: "UniswapV2" },
    // { key: "uniswapV3", label: "UniswapV3" },
  ],
  [ChainsToID.Sepolia]: [
    { key: "uniswapV2", label: "UniswapV2" },
    // { key: "uniswapV3", label: "UniswapV3" },
  ],
  [ChainsToID.Localhost]: [
    { key: "V2", label: "V2" },
    // { key: "uniswapV3", label: "UniswapV3" },
  ],
};

/**
 * 获取合约地址
 * @param chainId 
 * @returns router: 平台路由合约地址, swap: 交易合约地址
 */
export function getContractAddress(chainId: number): { router: Address, swap: Address, factory?: Address, platform_token?: Address, usdt?: Address, stable_token?: Address, feeTokens?: Token[] } {
  switch (chainId) {
    case ChainsToID.BSC:
      return {
        router: "0x10ED43C718714eb63d5aA57B78B54704E256024E" as Address,
        swap: "0x6355459Bbc25B1eD553e484138E7f4938234aed6" as Address,
        factory: "0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73" as Address,
        platform_token: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c" as Address,
        //usdt: "0x55d398326f99059fF775485246999027B3197955" as Address,
        stable_token: "0x55d398326f99059fF775485246999027B3197955" as Address,
        feeTokens:[
          {
            address: "0x55d398326f99059fF775485246999027B3197955" as Address,
            symbol: "USDT",
            decimals: 18,
          }
        ]
      }
    case ChainsToID.Ethereum:
      // 未配置
      return {
        router: process.env.NEXT_PUBLIC_ROUTER_CONTRACT_ETH as Address,
        swap: process.env.NEXT_PUBLIC_SWAP_CONTRACT_ETH as Address
      }
    case ChainsToID.Sepolia:
      return {
        router: "0xb5641E3d9aAa2e0D86c698778aF9ba1c7B5342eb" as Address,
        swap: "0x6b60bB3B57F919e1AFd822EaCe1497902581B2A6" as Address,
        factory: "0x8AEc993780130CFc58743DD3C034e23046E70F6B" as Address,
        platform_token: "0x81E8Ee36aef9814f2dCc5ba8f2d8cb54cb7af61A" as Address,
        //usdt: "0x5aa571fF619F78ADCDF61DEc5d3ffc5D73b969C0" as Address,
        stable_token: "0x5aa571fF619F78ADCDF61DEc5d3ffc5D73b969C0" as Address
      }
      case ChainsToID.Base:
      return {
        router: "0x4752ba5dbc23f44d87826276bf6fd6b1c372ad24" as Address,
        swap: "0xdDb130f9984167E53689dD63D10AFc98f0041FCc" as Address,
        factory: "0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6" as Address,
        platform_token: "0x4200000000000000000000000000000000000006" as Address,
        //usdt: "0xd9aaec86b65d86f6a7b5b1b0c42ffa531710b6ca" as Address,
        stable_token: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as Address,
        feeTokens:[
          {
            address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as Address,
            symbol: "USDC",
            decimals: 6,
          }
        ]
      }
    case ChainsToID.Localhost:
      return {
        router: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0" as Address,
        swap: "0x610178dA211FEF7D417bC0e6FeD39F05609AD788" as Address,
        factory: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512" as Address,
        platform_token: "0x5FbDB2315678afecb367f032d93F642f64180aa3" as Address,
        //usdt: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707" as Address,
        stable_token: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707" as Address,
        feeTokens:[
          {
            address: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707" as Address,
            symbol: "USDT",
            decimals: 18,
          }
        ]
      }
    default:
      return {
        router: process.env.NEXT_PUBLIC_ROUTER_CONTRACT_ETH as Address,
        swap: process.env.NEXT_PUBLIC_SWAP_CONTRACT_ETH as Address
      }
  }
}
/**
 * 第一个是主币 平台币，第二个是USDT
 * @param chainId 
 * @returns 
 */
export const getDefaultTokens = (chainId: number) => {
  switch (chainId) {
    case ChainsToID.BSC:
      return [
        {
          address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c" as Address,
          symbol: "BNB",
          decimals: 18,
        },
        {
          address: "0x55d398326f99059fF775485246999027B3197955" as Address,
          symbol: "USDT",
          decimals: 18,
        },
      ];
    case ChainsToID.Ethereum:
      return [
        {
          address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2" as Address,
          symbol: "ETH",
          decimals: 18,
        },
        {
          address: "0xdAC17F958D2ee523a2206206994597C13D831ec7" as Address,
          symbol: "USDT",
          decimals: 18,
        },
        // {
        //   address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48" as Address,
        //   symbol: "USDC",
        //   decimals: 18,
        // },
      ];
    case ChainsToID.Base:
      return [
        {
          address: "0x4200000000000000000000000000000000000006" as Address,
          symbol: "ETH",
          decimals: 18,
        },
        // {
        //   address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as Address,
        //   symbol: "USDC",
        //   decimals: 6,
        // },
        {
          address: "0x0b3e328455c4059EEb9e3f84b5543F74E24e7E1b" as Address,
          symbol: "VIRTUAL",
          decimals: 18,
        }
      ];
    case ChainsToID.Sepolia:
      return [
        {
          address: "0x81E8Ee36aef9814f2dCc5ba8f2d8cb54cb7af61A" as Address,
          symbol: "ETH",
          decimals: 18,
        },
        {
          address: "0x5aa571fF619F78ADCDF61DEc5d3ffc5D73b969C0" as Address,
          symbol: "USDT",
          decimals: 18,
        }
      ];
    case ChainsToID.Localhost:
      return [
        {
          address: "0x5FbDB2315678afecb367f032d93F642f64180aa3" as Address,
          symbol: "ETH",
          decimals: 18,
        },
        {
          address: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707" as Address,
          symbol: "USDT",
          decimals: 18,
        }
      ];
    default:
      return [];
  }
};

export const OperateType = {
  manual: "manual",
  sniper: "sniper",
  swapLimit: "swapLimit"
}
export const WalletMax = 5;
export const TaskMax = 5;

export function getGasObj(chainId: number) {
  switch (chainId) {
    case ChainsToID.BSC:
      return {
        approve: 500000,
        swap: 1250000,
        gasPrice: 1
      }
    case ChainsToID.Ethereum:
      return {
        approve: 200000,
        swap: 900000,
        gasPrice: 13
      };
    case ChainsToID.Sepolia:
      return {
        approve: 500000,
        swap: 571281913,
        gasPrice: 50 // 50gwei
      };
    case ChainsToID.Localhost:
      return {
        approve: 500000,
        swap: 30000000,
        gasPrice: 50 // 50gwei
      };
    case ChainsToID.Base:
      return {
        approve: 2e6,
        swap: 2e6,
        gasPrice: 0.005585059 // gwei
      };
    default:
      return {
        approve: 1200000,
        swap: 500000,
        gasPrice: 1
      };
  }
}





export const TransactionStatus = {
  reverted: "reverted",
  success: "success"
}

export const ZeroAddress = '0x0000000000000000000000000000000000000000'


export enum SafeCheckType {
  original,
  ifOk,
  ifBad
}
export function getInfoObj(label: string, value: string) {
  
  switch(label) {
    case "token_name":
      return {
        label: "项目名称",
        value: value,
        unit: "",
        icon: null
      }
    case "token_symbol":
      return {
        label: "项目代码",
        value: value,
        unit: "",
        icon: null
      }
    case "total_supply":
      return {
        label: "发行总量",
        value: value,
        unit: "",
        icon: null
      }
    case "buy_tax": 
      return {
        label: "买入税",
        value: Number(value) * 100,
        unit: "%",
        icon: null
      }
    case "sell_tax":
      return {
        label: "卖出税",
        value: Number(value) * 100,
        unit: "%",
        icon: null
      }
    case "is_honeypot":
      return {
        label: "像不像貔貅",
        value: value === "1" ? "像" : "不像",
        unit: "",
        icon: value === "1" ? "notsafe" : "safe"
      }
    case "is_open_source":
      return {
        label: "代码是否开源",
        value: value === "1" ? "是" : "否",
        unit: "",
        icon: value === "1" ? "safe" : "notsafe"
      }
    case "is_blacklisted":
      return {
        label: "黑名单功能",
        value: value === "1" ? "有" : "无",
        unit: "",
        icon: value === "1" ? "notsafe" : "safe"
      }
    case "is_whitelisted":
      return {
        label: "白名单功能",
        value: value === "1" ? "有" : "无",
        unit: "",
        icon: value === "1" ? "notsafe" : "safe"
      }
    case "is_proxy":
      return {
        label: "是否有代理合约",
        value: value === "1" ? "有" : "无",
        unit: "",
        icon: value === "1" ? "notsafe" : "safe"
      }
    
    case "owner_address": 
      return {
        label: "合约owner",
        value: value ===ZeroAddress ? "已弃权": "未弃权",
        unit: "",
        icon: value === ZeroAddress ? "safe" : "notsafe"
      }
    case "hidden_owner":
      return {
        label: "隐藏的拥有者",
        value: value === "1" ? "有": "没有",
        unit: "",
        icon: value === "1" ? "notsafe" : "safe"
      } 
    case "personal_slippage_modifiable":
      return {
        label: "针对个人设置滑点",
        value: value === "1" ? "有": "没有",
        unit: "",
        icon: value === "1" ? "notsafe" : "safe"
      } 
    default:
      return {
        label: "",
        value: "",
        unit: "",
        icon: null
      }
  }
}
 