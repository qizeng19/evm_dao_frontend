import { privateKeyToAccount } from "viem/accounts";
import {
  Address,
  Hex,
  erc20Abi,
} from "viem";

import { message } from "antd";
import { getContractAddress } from "@/common/constant";
import getSwapParam from "@/funcs/getSwapParam";
import { getPublicClient } from "../hooks/useGetClient";
import { getWalletClient } from "../hooks/useWalletClient";

export interface SwapParams {
  /** 链id */
  chainId: number;
  /** to地址 */
  path: Address[];
  /** from地址 */
  tokenAddress: Address;
  gasPrice: number;
  amount: bigint;
  minAmountOut: bigint;
  /** 接收地址 */
  to: Address;
  /** 税值 */
  taxValue?: number;
}

interface SwapResult {
  privateKey: string;
  success: boolean;
  message: string;
  transactionHash?: `0x${string}`;
}

export class BatchSwapManager {
  static refreshPage: () => void;
  private failedSwaps: { privateKey: string; params: SwapParams }[] = [];
  async batchSwap(
    params: SwapParams,
    privateKeys: string[]
  ): Promise<SwapResult[]> {
    const swapPromises = privateKeys.map((privateKey) =>
      this.performSwap(privateKey, params)
    );
    const results = await Promise.allSettled(swapPromises);

    const processedResults: SwapResult[] = results.map((result, index) => {
      if (result.status === "fulfilled") {
        return result.value;
      } else {
        const failedResult: SwapResult = {
          privateKey: privateKeys[index],
          success: false,
          message: result.reason.message || "Unknown error occurred",
        };
        this.failedSwaps.push({ privateKey: privateKeys[index], params });
        return failedResult;
      }
    });
    BatchSwapManager.refreshPage();
    return processedResults;
  }

  private async performSwap(
    privateKey: string,
    params: SwapParams
  ): Promise<SwapResult> {
    try {
      const result = await sendSwap(
        params.chainId,
        privateKey,
        params.tokenAddress,
        params.path,
        params.gasPrice,
        params.amount,
        params.minAmountOut,
        params.to,
        params.taxValue
      );

      if (!result.success) {
        this.failedSwaps.push({ privateKey, params });
      }
      return { privateKey, ...result };
    } catch (error) {
      this.failedSwaps.push({ privateKey, params });
      return { privateKey, success: false, message: (error as Error).message };
    }
  }

  async retryFailedSwaps(): Promise<SwapResult[]> {
    const results: SwapResult[] = [];
    const currentFailedSwaps = [...this.failedSwaps];
    this.failedSwaps = [];

    for (const { privateKey, params } of currentFailedSwaps) {
      const result = await this.performSwap(privateKey, params);
      results.push(result);
    }

    return results;
  }

  clearFailedSwaps(): void {
    this.failedSwaps = [];
    BatchSwapManager.refreshPage();
  }

  getFailedSwapsCount(): number {
    return this.failedSwaps.length;
  }
}

export async function sendSwap(
  chainId: number,
  privateKey: string,
  tokenAddress: Address,
  path: Address[],
  gasPrice: number,
  amount: bigint,
  minAmountOut: bigint,
  to: Address,
  taxValue?: number
) {
  
  const account = privateKeyToAccount(privateKey as Hex);
  try {

    const publicClient = getPublicClient(chainId)
    const routerContract = getContractAddress(chainId);

    // 创建钱包客户端
    const walletClient = getWalletClient(chainId, account)

    message.loading("正在执行交易", 0);
    const platformToken = getContractAddress(chainId).platform_token;
    if (platformToken === tokenAddress) {
      const balance = await publicClient.getBalance({
        address: account.address as `0x${string}`,
      });
      if (balance < amount) {
        message.destroy();
        return { success: false, message: "余额不足" };
      }
    } else {
      const approveData = await publicClient.readContract({
        address: tokenAddress as `0x${string}`,
        abi: erc20Abi,
        functionName: "allowance",
        args: [account.address, routerContract.swap],
      });
  
      if (approveData < amount) {
        message.destroy();
        return { success: false, message: "余额不足" };
      }
    }
    const swapParam:any = getSwapParam(
      chainId,
      path,
      amount,
      minAmountOut,
      to,
      account,
      gasPrice,
      taxValue
    );
    // console.log("swapParam", swapParam);
    const swapHash = await walletClient.writeContract(swapParam);
    console.log("swapHash", swapHash);
    // 等待swap交易确认
    const transactionReceipt = await publicClient.waitForTransactionReceipt({
      hash: swapHash,
    });
    message.destroy();
    console.log("transactionReceipt", transactionReceipt);
    if (transactionReceipt.status === "success") {
      return {
        success: true,
        message: "Swap completed successfully",
        transactionHash: swapHash,
      };
    } else {
      return { success: false, message: "transaction revert" };
    }
  } catch (error) {
    console.log("error11", error);
    message.destroy();
    return { success: false, message: (error as Error).message };
  }
}

