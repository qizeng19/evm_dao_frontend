import { ChainsToID, getContractAddress, getGasObj } from "@/common/constant";
import { Account, Address, parseGwei, parseUnits } from "viem";
import MySwapAbi from "@/abi/MySwap.json";
function getSwapParam(
    chainId: number,
    path: Address[],
    amount: bigint,
    minAmountOut: bigint,
    to: Address,
    account: Account,
    gasPrice: number,
    taxValue?: number
  ) {
    const contracts = getContractAddress(chainId);
    const gasObj = getGasObj(chainId);
    const approvegasPrice = parseGwei(gasObj.gasPrice.toString());
    const adjustedGasPrice =
      (approvegasPrice * parseUnits((gasPrice * 100).toString(), 0)) /
      parseUnits("100", 0);
    const deadline = Math.floor(Date.now() / 1000) + 60 * 10;
    if (chainId === ChainsToID.BSC || chainId === ChainsToID.Sepolia || chainId === ChainsToID.Localhost || chainId === ChainsToID.Base) {
      if (path[0] === contracts.platform_token) {
        return {
          address: contracts.swap,
          abi: MySwapAbi,
          functionName: "safeSwapETHForToken",
          args: [
            contracts.router,
            path,
            minAmountOut,
            taxValue,
            to || (account.address as Address),
            deadline,
          ],
          gas: parseUnits(gasObj.swap.toString(), 0),
          gasPrice: adjustedGasPrice,
          value: amount,
        };
      } else if (path[path.length - 1] === contracts.platform_token) {
        return {
          address: contracts.swap,
          abi: MySwapAbi,
          functionName: "safeSwapTokenForETH",
          args: [
            contracts.router,
            path,
            amount,
            minAmountOut,
            taxValue,
            to || (account.address as Address),
            deadline,
          ],
          gas: parseUnits(gasObj.swap.toString(), 0),
          gasPrice: adjustedGasPrice,
        };
      } else {
        return {
          address: contracts.swap,
          abi: MySwapAbi,
          functionName: "safeSwap",
          args: [
            contracts.router,
            path,
            amount,
            minAmountOut,
            taxValue,
            to || (account.address as Address),
            deadline,
          ],
          gas: parseUnits(gasObj.swap.toString(), 0),
          gasPrice: adjustedGasPrice,
        };
      }
    }
  }

export default getSwapParam;