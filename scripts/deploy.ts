import { vars } from "hardhat/config";
import { HardhatRuntimeEnvironment } from "hardhat/types";
import { randomBytes } from "ethers";
const {upgrades } = require("hardhat");
require('dotenv').config();
const hre = require("hardhat");
import weths from "../chaindatas/weth.json";
async function main() {

  const [owner,owner1] = await hre.ethers.getSigners();

  // 直接定义初始化参数
  const tokenName = "gtBitcoin";
  const tokenSymbol = "gtBtc";
  const tokenCurrency = "gtBtc";
  const tokenDecimals = 8;
  const blacklister = owner.address;
  const lostAndFound = owner.address;
  const rateController = owner.address;
  const exchangeRate = 1000000;
  const maxSupply = "1000000000000000000000000000";
  const FiatToken = await hre.ethers.getContractFactory("FiatToken");
  const fiatToken = await upgrades.deployProxy(FiatToken, [
    tokenName,
    tokenSymbol,
    tokenCurrency,
    tokenDecimals,
    blacklister,
    rateController,
    lostAndFound,
    exchangeRate,
    maxSupply
  ], { initializer: 'initialize',kind: 'uups' });
  const FiatTokenAddress = await fiatToken.getAddress();
  console.log("FiatToken deployed to:",FiatTokenAddress );


}


main()
  .then(() => process.exit(0))
  .catch((error) => {
      console.error(error);
      process.exit(1);
  });