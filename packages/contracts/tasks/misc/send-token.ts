import { formatUnits, isAddress, parseUnits } from 'ethers';

import { __scope } from './__scope';

interface Args {
  token: string;
  from: string;
  to: string;
  value: string;
}

`
# public network test account
pnpm hardhat misc send-token --token   LBTC --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token miLBTC --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token    ETH --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token  miETH --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDT --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDT --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDe --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDe --from treasury --to 0x7c0001dA2271dd60D24f8814Cf9a80e7a154B1ba --value 10 --network mitosis:testnet

# trading test account (4000D-EOA): 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF
pnpm hardhat misc send-token --token   LBTC --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token miLBTC --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token    ETH --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token  miETH --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDT --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDT --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDe --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDe --from treasury --to 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF --value 10 --network mitosis:testnet

# trading test account (4000D-TradinGAccount): 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed
pnpm hardhat misc send-token --token   LBTC --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token miLBTC --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token    ETH --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token  miETH --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDT --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDT --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDe --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDe --from treasury --to 0x4Dc13dA8D2F4949565a820F64B30D55aD7eAc2Ed --value 10 --network mitosis:testnet


# trading test account: 0x07ce3e0115A9f8D73826E5D4dAEf1Fe3f7bD64eF
pnpm hardhat misc send-eth                  --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 1 --network mitosis:testnet
pnpm hardhat misc send-token --token   LBTC --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token miLBTC --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 0.0009 --network mitosis:testnet
pnpm hardhat misc send-token --token    ETH --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token  miETH --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 0.00277778 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDT --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDT --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token   USDe --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 10 --network mitosis:testnet
pnpm hardhat misc send-token --token miUSDe --from treasury --to 0x1c8e52340E9baA7AD90300Bd0Aa0898f98B27ec1 --value 10 --network mitosis:testnet

# dToken to deployer

pnpm hardhat misc send-token --token 0x96bB98dCcA0464E4C207eE6B07eDa6795C7ABc09 --from treasury --to deployer --value 8 --network mitosis:testnet # dLBTC
pnpm hardhat misc send-token --token 0xeA025E89E65ac0c84d42b5D433Ea5039cd4086e6 --from treasury --to deployer --value 8 --network mitosis:testnet # dmiLBTC
pnpm hardhat misc send-token --token 0x99a341956A4f697a817D3caD3F439d633F995B87 --from treasury --to deployer --value 500 --network mitosis:testnet # dETH

# redeemed assets from deployer to treasury
pnpm hardhat misc send-token --token LBTC   --from deployer --to treasury --value 8.02392389 --network mitosis:testnet
pnpm hardhat misc send-token --token miLBTC --from deployer --to treasury --value 8.08303763 --network mitosis:testnet
pnpm hardhat misc send-token --token ETH    --from deployer --to treasury --value 500.231890697047223 --network mitosis:testnet

`;
__scope
  .task('send-token', 'Send native token')
  .addParam('token', 'Token address')
  .addParam('from', 'From address')
  .addParam('to', 'To address')
  .addParam('value', 'ETH amount')
  .setAction(async ({ token, from, to, value }: Args, hre) => {
    const { getEOAAddress, getTokenAddress, getPrefixedAddress, waitAndLogAccumulatedGasUsed } = await import('@lib');

    const fromSigner = await hre.ethers.getSigner(isAddress(from) ? from : getEOAAddress(from));

    const toAddress = isAddress(to) ? to : getEOAAddress(to);
    const tokenAddress = isAddress(token) ? token : (token as string).startsWith('contract:') ? getPrefixedAddress(token) : getTokenAddress(token);

    const tokenContract = await hre.ethers.getContractAt('ERC20', tokenAddress);
    const tokenDecimals = await tokenContract.decimals();
    const tokenSymbol = await tokenContract.symbol();

    const balance = await tokenContract.balanceOf(fromSigner);

    console.log(`Balance of ${from}: ${formatUnits(balance, tokenDecimals)} ${tokenSymbol}`);

    const amount = parseUnits(value, tokenDecimals);

    if (balance < amount) {
      throw new Error(`Insufficient balance: ${formatUnits(balance, tokenDecimals)} ${tokenSymbol} < ${value} ${tokenSymbol}`);
    }

    const tx = await tokenContract.connect(fromSigner).transfer(toAddress, amount);

    await waitAndLogAccumulatedGasUsed(tx, `send ${value} ${tokenSymbol} from ${from} to ${to}`);
  });
