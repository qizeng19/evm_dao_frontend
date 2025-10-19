import { publicClient } from './client';
import { formatEther } from 'viem';
import { 
  TREASURY_CONTRACT_ADDRESS, 
  treasuryAbi, 
  SHARE_CONTRACT_ADDRESS, 
  shareAbi 
} from './getAbiAndAdress';

/**
 * 调试函数，用于检查合约状态
 */
export async function debugContractState() {
  try {
    console.log("=== 开始合约状态调试 ===");
    console.log("Treasury合约地址:", TREASURY_CONTRACT_ADDRESS);
    console.log("Share合约地址:", SHARE_CONTRACT_ADDRESS);

    // 检查Share合约
    if (SHARE_CONTRACT_ADDRESS) {
      try {
        // 获取Share合约名称和符号
        const name = await publicClient.readContract({
          address: SHARE_CONTRACT_ADDRESS,
          abi: shareAbi,
          functionName: 'name',
        });
        
        const symbol = await publicClient.readContract({
          address: SHARE_CONTRACT_ADDRESS,
          abi: shareAbi,
          functionName: 'symbol',
        });
        
        console.log("Share合约名称:", name);
        console.log("Share合约符号:", symbol);
        
        // 获取Share合约总供应量
        const totalSupply = await publicClient.readContract({
          address: SHARE_CONTRACT_ADDRESS,
          abi: shareAbi,
          functionName: 'totalSupply',
        });
        
        console.log("Share总供应量(原始):", totalSupply);
        console.log("Share总供应量(格式化):", formatEther(totalSupply as bigint));
        
        // 获取Treasury持有的Share余额
        const treasuryBalance = await publicClient.readContract({
          address: SHARE_CONTRACT_ADDRESS,
          abi: shareAbi,
          functionName: 'balanceOf',
          args: [TREASURY_CONTRACT_ADDRESS],
        });
        
        console.log("Treasury持有的Share余额(原始):", treasuryBalance);
        console.log("Treasury持有的Share余额(格式化):", formatEther(treasuryBalance as bigint));
      } catch (error) {
        console.error("Share合约调用失败:", error);
      }
    }
    
    // 检查Treasury合约
    if (TREASURY_CONTRACT_ADDRESS) {
      try {
        // 获取Share分配比例
        const shareSplit = await publicClient.readContract({
          address: TREASURY_CONTRACT_ADDRESS,
          abi: treasuryAbi,
          functionName: 'shareSplit',
        });
        
        console.log("Share分配比例:", shareSplit);
        
        // 获取投资设置
        const investmentSettings = await publicClient.readContract({
          address: TREASURY_CONTRACT_ADDRESS,
          abi: treasuryAbi,
          functionName: 'investmentSettings',
        });
        
        console.log("投资设置:", investmentSettings);
        
        // 获取Share代币地址
        const shareAddress = await publicClient.readContract({
          address: TREASURY_CONTRACT_ADDRESS,
          abi: treasuryAbi,
          functionName: 'share',
        });
        
        console.log("Treasury中存储的Share地址:", shareAddress);
        console.log("是否与导入的Share地址匹配:", shareAddress === SHARE_CONTRACT_ADDRESS);
      } catch (error) {
        console.error("Treasury合约调用失败:", error);
      }
    }
    
    console.log("=== 合约状态调试结束 ===");
  } catch (error) {
    console.error("调试过程中发生错误:", error);
  }
}
