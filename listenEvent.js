// 监听某个合约
const { ethers } = require("ethers");
const ERC20ABIJson = require(`./abi/MyERC20.json`)
const abi  = ERC20ABIJson.abi;
const address = ERC20ABIJson.address;

function getFunctionID() {
    let transferTopic = ethers.utils.keccak256(
    ethers.utils.toUtf8Bytes("Transfer(address,address,uint256)"));
    console.log("transferTopic:" + transferTopic)
    let id = ethers.utils.id("Transfer(address,address,uint256)")
    console.log("Transfer:" + id);
}

async function parseTransferEvent(event) {
    const TransferEvent = new ethers.Interface(["event Transfer(address indexed from,address indexed to,uint256 value)"]);
    let decodedData = TransferEvent.parseLog(event);
    console.log("from:" + decodedData.args.from);
    console.log("to:" + decodedData.args.to);
    console.log("value:" + decodedData.args.value.toString());
}

async function main() {
    let provider = new ethers.WebSocketProvider('wss://polygon-amoy-bor-rpc.publicnode.com')
    let myerc20 = new ethers.Contract(address, abi, provider)

    let filter = myerc20.filters.Transfer()

    // let filter = myerc20.filters.Transfer(owner.address)
    // let filter = myerc20.filters.Transfer(null, owner.address)
    // logsFrom = await erc20.queryFilter(filter, -10, "latest");

    // filter = {
    //     address: ERC20Addr.address,
    //     topics: [
    //         ethers.utils.id("Transfer(address,address,uint256)")
    //     ]
    // }

    provider.on({address:"0x59d96aC854b951312a092cE8DeCf2d65aD72c7e8"}, (event) => {
        console.log('event====>',event);
        
        parseTransferEvent(event);
    })
}

main()