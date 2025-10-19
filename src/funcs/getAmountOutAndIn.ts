import RouterABI from "@/abi/Router.json";
import { getContractAddress, getDefaultTokens, Token } from "@/common/constant";
import { Address, encodeFunctionData, erc20Abi, getContract, parseUnits } from "viem";

export const getAmountsOut = async (
  client: any,
  fromAmount: any,
  fromToken: any,
  toToken: any,
 
  chainId: number
) => {
  const routerContract = getContractAddress(chainId);
  const paths = getPath(fromToken?.address as Address, toToken?.address as Address, chainId)
  const amountIn = parseUnits(fromAmount.toString(), fromToken.decimals)
  try {
    const contract:any = getContract({
      address: routerContract.router,
      abi: RouterABI,
      client: client,}
    )
    const v2CallsParams = paths.map(path => {
      return  [
          amountIn,
          path
        ]
    })
    const result = (await Promise.allSettled(v2CallsParams.map(async (param) => {  
      const amountOut = await contract.read.getAmountsOut(param)
      return {
        amountOut: amountOut[amountOut.length - 1],
        path: param[1] as Address[],
        amountInList: amountOut
      }
    })))
    .filter((e:any) => {
      return e.status === 'fulfilled'
    })
    .map((e:any) => e.value) // 提取成功请求的值
    .sort((pathA:any, pathB:any) => {
      if (pathA.amountOut === pathB.amountOut) return 0;
      return pathA.amountOut > pathB.amountOut ? -1 : 1
    })
    if(result.length){
      return result[0]
    }
    throw new Error("No liquidity")
  } catch (error) {
    console.error("Error getting getAmountsOut :", error);
    throw error
  }
};

export const getAmountsIn = async (
  client: any,
  toAmount: any,
  fromToken: any,
  toToken: any,
  chainId: number
) => {
  const routerContract = getContractAddress(chainId);
  const paths = getPath(fromToken?.address as Address, toToken?.address as Address, chainId)

  const amountOut = parseUnits(toAmount.toString(), toToken.decimals)
  try {
    const contract:any = getContract({
      address: routerContract.router,
      abi: RouterABI,
      client: client,}
    )
    const v2CallsParams = paths.map(path => {
      return  [
        amountOut,
          path
        ]
    })
    const result = (await Promise.allSettled(v2CallsParams.map(async (param) => {  
      const amountOut = await contract.read.getAmountsIn(param)
      return {
        amountOut: amountOut[0],
        path: param[1] as Address[],
        amountInList: amountOut
      }
    })))
    .filter((e:any) => e.status === 'fulfilled')
    .map((e:any) => e.value) // 提取成功请求的值
    .sort((pathA:any, pathB:any) => {
      return pathA.amountOut > pathB.amountOut ? -1 : 1
    })
    console.log(result, "result")
    if(result.length){
      return result[0]
    }
    throw new Error("No liquidity")
  } catch (error) {
    console.error("Error getting getAmountsOut :", error);
    throw error
  }










  // const routerContract = getContractAddress(chainId);
  // return await client.readContract({
  //   address: routerContract.router,
  //   abi: RouterABI,
  //   functionName: "getAmountsIn",
  //   args: [
  //     parseUnits(toAmount.toString(), toToken.decimals),
  //     path,
  //   ],
  // });
};
export async function getTokenInfo(chainId: number, tokenAddress: Address) {
  try {
    const response = await fetch(
      `https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${tokenAddress}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    if(data.message == "OK"){
      return data.result[tokenAddress]
    }
  } catch (error) {
    console.error("获取数据时出错:", error);
  }
}
export const getSimulateAmountOut = async (
  client: any,
  fromAmount: any,
  fromToken: any,
  toToken: any,
  path: Address[],
  chainId: number,
  to: Address | undefined
) => {
  const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes from now
  const routerContract = getContractAddress(chainId);

  // try {
  //     const result = await client.call({
  //       to: fromToken.address,
  //       data: encodeFunctionData({
  //         abi: erc20Abi,
  //         functionName: 'approve',
  //         args: [routerContract.router, parseUnits(fromAmount.toString(), 18)]  // 假设代币有18位小数
  //       }),
  //       from: to  // 指定调用者地址
  //     })

  //     console.log('Approve simulation result:', result)
  //     return result
  //   } catch (error) {
  //     console.error('Approve simulation failed:', error)
  //     throw error
  //   }
  fetch("/api/getTokenInfo")
    .then((res) => res.json())
    .then((data) => {
      console.log("data@@@@", data);
    });

  return;

  const approveData = await client.readContract({
    address: fromToken.address,
    abi: erc20Abi,
    functionName: "allowance",
    args: [to, routerContract.router], // 假设代币有18位小数
  });
  console.log("approveData", approveData);

  const p = [
    parseUnits(fromAmount.toString(), fromToken.decimals), // 假设输入代币有18位小数
    parseUnits("0", toToken.decimals), // 假设输出代币有18位小数
    path,
    to,
    BigInt(deadline),
  ];
  console.log("p", p);
  const result = await client.call({
    to: routerContract.router,
    data: encodeFunctionData({
      abi: RouterABI,
      functionName: "swapExactTokensForTokens",
      args: [
        parseUnits(fromAmount.toString(), fromToken.decimals), // 假设输入代币有18位小数
        parseUnits("0", toToken.decimals), // 假设输出代币有18位小数
        path,
        to,
        BigInt(deadline),
      ],
    }),
  });
  console.log("result@@@@@@@@", result);

  // const { request } = await client.simulateContract({
  //     account,
  //     address: path[0],
  //     abi: erc20,
  //     functionName: 'approve',
  //     args: [process.env.NEXT_PUBLIC_ROUTER_CONTRACT as `0x${string}`, parseUnits(amountIn, 18)]

  // })
  // const data = await walletClient.writeContract(request)
  // console.log("dataaa", data)
  return;

  // return await walletClient.writeContract({
  //     address: path[0] as `0x${string}`,
  //     abi: tokenAbi,
  //     functionName: 'approve',
  //     args: [
  //         process.env.NEXT_PUBLIC_ROUTER_CONTRACT as `0x${string}`,
  //         parseUnits(amountIn, 18),
  //     ]
  // });
  //console.log("result1", result1)

  // 使用 ABI 编码函数数据
  // const functionData = encodeFunctionData({
  //     abi: parseAbi(uniswapRouterAbi),
  //     functionName: 'swapExactTokensForTokens',
  //     args: [parseUnits(amountIn, 18), parseUnits("0", 0), path, "0x3A182B1b55649727722903f64B1FB5b7bf4A9Eb1", deadline]
  // });
  // try {
  //     const result = await walletClient.call({
  //         to: process.env.NEXT_PUBLIC_ROUTER_CONTRACT as `0x${string}`,
  //         data: functionData          // 编码后的函数数据
  //     });

  //     console.log("模拟交易成功:", result);
  // } catch (error) {
  //     console.error("模拟交易失败:", error);
  // }
};
export const getPath =  (fromTokenAddress: Address, toTokenAddress: Address, chainId: number) => {
  const defaultTokens = getDefaultTokens(chainId);
  const paths = [
      [
        fromTokenAddress,
        toTokenAddress
      ]
    ]
    for (let i = 0; i < defaultTokens.length; i++) {
      const base = defaultTokens[i] as Token
      if (fromTokenAddress === base.address || toTokenAddress === base.address) {
        continue
      }
      paths.push([
        fromTokenAddress,
        base.address as Address,
        toTokenAddress
      ])
    }
  
    return paths


}
