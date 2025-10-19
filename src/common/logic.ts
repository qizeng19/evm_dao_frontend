import { bsc, mainnet, base, sepolia } from 'viem/chains'
import Decimal from 'decimal.js'
export const ChainList = [bsc, mainnet, base, sepolia]
export function computePriceImpact(amountOut: bigint, reserveOut: bigint) {
    if (amountOut === BigInt(0) || reserveOut === BigInt(0)) {
      return 0
    }
    let r1 = amountOut * BigInt(1000000)
    r1 = r1 / (reserveOut * BigInt(100))
  
    return new Decimal(r1.toString()).div(100).toNumber()
  }
  