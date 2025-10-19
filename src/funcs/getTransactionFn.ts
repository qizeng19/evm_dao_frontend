import { decodeAbiParameters, Hex, slice } from "viem";

export const getTransactionFn = async (txHash: Hex, client: any) => {
  // const hash = "0x3c16c08c2bafc3816e43ba9cc2942df265bf25cf7a31295b2cf9cf85ad8586f1"
  try {
    const result = await client.getTransaction({ hash: txHash });
    const input: Hex = result?.input;
    //console.log("完整交易结果:", result);
    //console.log("原始输入数据:", input);

    // 去掉函数选择器（前4个字节）
    const inputWithoutSelector = slice(input, 4);

    let values:any;  
    let namedValues:any;
    if(result.value !== BigInt(0)){
      values = decodeAbiParameters(
        [
          { type: "address", name: "_router" },
          { type: "address[]", name: "path" },
          { type: "uint256", name: "amountOutMin" },
          { type: "uint256", name: "tax" },
          { type: "address", name: "to" },
          { type: "uint256", name: "deadline" },
        ],
        inputWithoutSelector
      );
      const path = values[1]
      namedValues = {
        amountIn: result.value,
        //path: values[1],
        minAmountOut: values[2],
        fromToken: path[0],
        toToken: path[path.length-1],
        //to: values[3],
        //swapNumbers: values[4],
        txHash: txHash,
        key: txHash,
        fromWallet: result?.from,
        toWallet: result?.to,
        chainId: result?.chainId
      };
    }else {
       values = decodeAbiParameters(
        [
          { type: "address", name: "_router" },
          { type: "address[]", name: "path" },
          { type: "uint256", name: "amountIn" },
          { type: "uint256", name: "amountOutMin" },
          { type: "uint256", name: "tax" },
          { type: "address", name: "to" },
          { type: "uint256", name: "deadline" },
        ],
        inputWithoutSelector
      ); 
      const path = values[1]
      namedValues = {
        amountIn: values[2],
        //path: values[1],
        minAmountOut: values[3],
        fromToken: path[0],
        toToken: path[path.length-1],
        //to: values[3],
        //swapNumbers: values[4],
        txHash: txHash,
        key: txHash,
        fromWallet: result?.from,
        toWallet: result?.to,
        chainId: result?.chainId
      };
    }
    //console.log("解码后的参数:", values);

     
    //console.log("命名后的参数:", namedValues);
    return namedValues;
  } catch (error) {
    console.error("解码过程中出错:", error);
    return {};
  }
};
