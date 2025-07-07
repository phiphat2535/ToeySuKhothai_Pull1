import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * 与已部署的FiatToken合约交互的脚本
 * 使用方法: npx hardhat run scripts/interact-with-token.ts --network <network_name>
 */
async function main() {
  // 获取当前网络名称
  const networkName = process.env.HARDHAT_NETWORK || "localhost";
  console.log(`当前网络: ${networkName}`);

  // 获取部署信息
  const deploymentPath = path.join(__dirname, "..", "deployments", `${networkName}-deployment.json`);
  
  if (!fs.existsSync(deploymentPath)) {
    console.error(`找不到部署信息文件: ${deploymentPath}`);
    console.error(`请先在 ${networkName} 网络上部署合约`);
    return;
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const proxyAddress = deploymentInfo.proxyAddress;
  
  console.log(`代理合约地址: ${proxyAddress}`);
  console.log(`实现合约地址: ${deploymentInfo.implementationAddress}`);

  // 获取签名者
  const [owner, user1] = await ethers.getSigners();
  console.log(`操作账户地址: ${owner.address}`);

  // 连接到合约
  const FiatToken = await ethers.getContractFactory("FiatTokenV2");
  const fiatToken = FiatToken.attach(proxyAddress);

  // 显示合约基本信息
  console.log("\n==== 合约基本信息 ====");
  console.log(`代币名称: ${await fiatToken.name()}`);
  console.log(`代币符号: ${await fiatToken.symbol()}`);
  console.log(`代币小数位: ${await fiatToken.decimals()}`);
  console.log(`代币总供应量: ${ethers.formatUnits(await fiatToken.totalSupply(), await fiatToken.decimals())}`);
  console.log(`合约版本: ${await fiatToken.version()}`);
  console.log(`合约所有者: ${await fiatToken.owner()}`);
  console.log(`合约是否暂停: ${await fiatToken.paused()}`);
  console.log(`当前汇率: ${await fiatToken.getExchangeRate()}`);
  console.log(`汇率小数位: ${await fiatToken.getExchangeRateDecimals()}`);

  // 交互菜单
  const readline = require("readline").createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log("\n==== 交互菜单 ====");
  console.log("1. 铸造代币");
  console.log("2. 转账代币");
  console.log("3. 查询余额");
  console.log("4. 配置铸币者");
  console.log("5. 更新汇率");
  console.log("6. 暂停合约");
  console.log("7. 恢复合约");
  console.log("8. 添加地址到黑名单");
  console.log("9. 从黑名单移除地址");
  console.log("0. 退出");

  const question = () => {
    readline.question("\n请选择操作 (0-9): ", async (choice) => {
      try {
        switch (choice) {
          case "1": // 铸造代币
            await mintTokens(fiatToken, owner, readline);
            break;
          case "2": // 转账代币
            await transferTokens(fiatToken, owner, readline);
            break;
          case "3": // 查询余额
            await checkBalance(fiatToken, readline);
            break;
          case "4": // 配置铸币者
            await configureMinter(fiatToken, owner, readline);
            break;
          case "5": // 更新汇率
            await updateExchangeRate(fiatToken, owner, readline);
            break;
          case "6": // 暂停合约
            await pauseContract(fiatToken, owner);
            break;
          case "7": // 恢复合约
            await unpauseContract(fiatToken, owner);
            break;
          case "8": // 添加地址到黑名单
            await blacklistAddress(fiatToken, owner, readline);
            break;
          case "9": // 从黑名单移除地址
            await unblacklistAddress(fiatToken, owner, readline);
            break;
          case "0": // 退出
            console.log("退出程序");
            readline.close();
            return;
          default:
            console.log("无效选择，请重新输入");
        }
        question();
      } catch (error) {
        console.error("操作失败:", error);
        question();
      }
    });
  };

  question();
}

// 铸造代币
async function mintTokens(fiatToken: any, owner: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入接收地址: ", (recipient) => {
      readline.question("请输入铸造数量: ", async (amount) => {
        try {
          const decimals = await fiatToken.decimals();
          const mintAmount = ethers.parseUnits(amount, decimals);
          
          console.log(`铸造 ${amount} 代币到地址 ${recipient}...`);
          const tx = await fiatToken.mint(recipient, mintAmount);
          await tx.wait();
          
          console.log(`交易成功: ${tx.hash}`);
          console.log(`新的总供应量: ${ethers.formatUnits(await fiatToken.totalSupply(), decimals)}`);
          resolve(true);
        } catch (error) {
          console.error("铸造失败:", error);
          resolve(false);
        }
      });
    });
  });
}

// 转账代币
async function transferTokens(fiatToken: any, owner: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入接收地址: ", (recipient) => {
      readline.question("请输入转账数量: ", async (amount) => {
        try {
          const decimals = await fiatToken.decimals();
          const transferAmount = ethers.parseUnits(amount, decimals);
          
          console.log(`转账 ${amount} 代币到地址 ${recipient}...`);
          const tx = await fiatToken.transfer(recipient, transferAmount);
          await tx.wait();
          
          console.log(`交易成功: ${tx.hash}`);
          console.log(`发送方余额: ${ethers.formatUnits(await fiatToken.balanceOf(owner.address), decimals)}`);
          console.log(`接收方余额: ${ethers.formatUnits(await fiatToken.balanceOf(recipient), decimals)}`);
          resolve(true);
        } catch (error) {
          console.error("转账失败:", error);
          resolve(false);
        }
      });
    });
  });
}

// 查询余额
async function checkBalance(fiatToken: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入查询地址: ", async (address) => {
      try {
        const decimals = await fiatToken.decimals();
        const balance = await fiatToken.balanceOf(address);
        
        console.log(`地址 ${address} 的余额: ${ethers.formatUnits(balance, decimals)}`);
        resolve(true);
      } catch (error) {
        console.error("查询失败:", error);
        resolve(false);
      }
    });
  });
}

// 配置铸币者
async function configureMinter(fiatToken: any, owner: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入铸币者地址: ", (minter) => {
      readline.question("请输入铸币额度: ", async (allowance) => {
        try {
          const decimals = await fiatToken.decimals();
          const minterAllowance = ethers.parseUnits(allowance, decimals);
          
          console.log(`配置铸币者 ${minter} 额度为 ${allowance}...`);
          const tx = await fiatToken.configureMinter(minter, minterAllowance);
          await tx.wait();
          
          console.log(`交易成功: ${tx.hash}`);
          console.log(`铸币者 ${minter} 的额度: ${ethers.formatUnits(await fiatToken.minterAllowance(minter), decimals)}`);
          resolve(true);
        } catch (error) {
          console.error("配置失败:", error);
          resolve(false);
        }
      });
    });
  });
}

// 更新汇率
async function updateExchangeRate(fiatToken: any, owner: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入新汇率 (6位小数精度): ", async (rate) => {
      try {
        const newRate = parseInt(rate);
        
        console.log(`更新汇率为 ${newRate}...`);
        const tx = await fiatToken.updateExchangeRate(newRate);
        await tx.wait();
        
        console.log(`交易成功: ${tx.hash}`);
        console.log(`当前汇率: ${await fiatToken.getExchangeRate()}`);
        resolve(true);
      } catch (error) {
        console.error("更新失败:", error);
        resolve(false);
      }
    });
  });
}

// 暂停合约
async function pauseContract(fiatToken: any, owner: any) {
  try {
    console.log("暂停合约...");
    const tx = await fiatToken.pause();
    await tx.wait();
    
    console.log(`交易成功: ${tx.hash}`);
    console.log(`合约是否暂停: ${await fiatToken.paused()}`);
    return true;
  } catch (error) {
    console.error("暂停失败:", error);
    return false;
  }
}

// 恢复合约
async function unpauseContract(fiatToken: any, owner: any) {
  try {
    console.log("恢复合约...");
    const tx = await fiatToken.unpause();
    await tx.wait();
    
    console.log(`交易成功: ${tx.hash}`);
    console.log(`合约是否暂停: ${await fiatToken.paused()}`);
    return true;
  } catch (error) {
    console.error("恢复失败:", error);
    return false;
  }
}

// 添加地址到黑名单
async function blacklistAddress(fiatToken: any, owner: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入要加入黑名单的地址: ", async (address) => {
      try {
        console.log(`将地址 ${address} 添加到黑名单...`);
        const tx = await fiatToken.blacklist(address);
        await tx.wait();
        
        console.log(`交易成功: ${tx.hash}`);
        console.log(`地址 ${address} 是否在黑名单中: ${await fiatToken.isBlacklisted(address)}`);
        resolve(true);
      } catch (error) {
        console.error("添加失败:", error);
        resolve(false);
      }
    });
  });
}

// 从黑名单移除地址
async function unblacklistAddress(fiatToken: any, owner: any, readline: any) {
  return new Promise((resolve) => {
    readline.question("请输入要从黑名单移除的地址: ", async (address) => {
      try {
        console.log(`将地址 ${address} 从黑名单移除...`);
        const tx = await fiatToken.unBlacklist(address);
        await tx.wait();
        
        console.log(`交易成功: ${tx.hash}`);
        console.log(`地址 ${address} 是否在黑名单中: ${await fiatToken.isBlacklisted(address)}`);
        resolve(true);
      } catch (error) {
        console.error("移除失败:", error);
        resolve(false);
      }
    });
  });
}

// 执行主函数
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("脚本执行失败:", error);
    process.exit(1);
  });
