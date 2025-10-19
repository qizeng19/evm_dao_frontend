export default function getErrorMsg(error: string) {
    if (error.includes("Slippage is too low")) {
        return "滑点过低，请清空交易，调整滑点！"
    }
    return error
}