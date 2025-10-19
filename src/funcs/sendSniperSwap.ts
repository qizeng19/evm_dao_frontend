import { privateKeyToAccount } from "viem/accounts";
import { createPublicClient, http, createWalletClient, Address, Hex } from "viem";
import { ChainList } from "@/common/logic";
import { message } from "antd";
import { TransactionStatus } from "@/common/constant";
import getSwapParam from "@/funcs/getSwapParam";
import { getPublicClient } from "@/hooks/useGetClient";
import { getWalletClient } from "@/hooks/useWalletClient";

export interface SniperSwapParams {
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
  /** 交换次数 */
  swapNumbers: number;
  adjustGasPrice: bigint;
  estimatedGasSwap: bigint;
  taskId: string;
  taxValue: number;
}

interface SwapResult {
  privateKey: string;
  success: boolean;
  message: string;
  status?: string,
  swapHash?:`0x${string}`

}

export class BatchSwapSniperManager {
  static refreshPage: () => void;
  private failedSwaps: { privateKey: string; params: SniperSwapParams }[] = [];
  private swapInProgress: { [key: string]: boolean } = {};
  async batchSwap(params: SniperSwapParams, privateKeys: string[]): Promise<SwapResult[]> {
    const swapPromises = privateKeys.map(privateKey => this.performSwap(privateKey, params));
    const results = await Promise.allSettled(swapPromises);

    const processedResults: SwapResult[] = results.map((result, index) => {
      //console.log("result", result)
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        const failedResult: SwapResult = {
          privateKey: privateKeys[index],
          success: false,
          message: result.reason.message || 'Unknown error occurred'
        };
        this.failedSwaps.push({ privateKey: privateKeys[index], params });
        return failedResult;
      }
    });
    BatchSwapSniperManager.refreshPage()
    return processedResults;
  }

  private async performSwap(privateKey: string, params: SniperSwapParams): Promise<SwapResult> {
    if (this.swapInProgress[params.taskId]) {
      return { privateKey, success: false, message: "交易正在进行中" };
    }

    this.swapInProgress[params.taskId] = true;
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
        params.swapNumbers,
        params.adjustGasPrice,
        params.estimatedGasSwap,
        params.taskId,
        params.taxValue
      );

      if (!result.success) {
        this.failedSwaps.push({ privateKey, params });
      }

      return { privateKey, ...result };
    } catch (error) {
      this.failedSwaps.push({ privateKey, params });
      return { privateKey, success: false, message: (error as Error).message };
    }finally {
      this.swapInProgress[params.taskId] = false;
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
    BatchSwapSniperManager.refreshPage()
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
  swapNumbers: number,  
  adjustGasPrice: bigint,
  estimatedGasSwap: bigint,
  taskId: string,
  taxValue: number
) {
  const account = privateKeyToAccount(privateKey as Hex);
  try {
    // 创建客户端
    const publicClient = getPublicClient(chainId)
    const walletClient = getWalletClient(chainId, account)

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
    console.log("swapParam", swapParam)
    // 模拟交易 如果成功 才进行交易
    const { result } = await publicClient.simulateContract({...swapParam,account:account.address as Address})
    console.log('result :>> ', result);
    if(result === 1234) {
      return { success: false, message: `继续等待中...` }
    }
    // 进行真实交易
    const swapHash = await walletClient.writeContract(swapParam);
    console.log("swapHash", swapHash)
    // 等待swap交易确认
    const transactionReceipt = await publicClient.waitForTransactionReceipt({ hash: swapHash });
    message.destroy()
    console.log("transactionReceipt", transactionReceipt)
    if(transactionReceipt.status ===TransactionStatus.success) {
      return { success: true, message: "狙击任务执行成功",status:TransactionStatus.success, swapHash: swapHash };
    } else {
      // success：true 停止循环
      return { success: true, message: "transaction revert", status: TransactionStatus.reverted,swapHash: swapHash };
    }
  } catch (error) {
    console.log("error1", error)
    message.destroy()
    return { success: false, message: (error as Error).message };
  }
}



