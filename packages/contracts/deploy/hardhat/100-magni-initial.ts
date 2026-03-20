import { parseEther } from 'ethers';

import { parseBTC } from '@IHB1-Foundation/magni-common';
import { deployProxyAdmin } from '@deploy/common/ProxyAdmin';
import { deployAccount } from '@deploy/common/account/Account';
import { deployAccountFactory } from '@deploy/common/account/AccountFactory';
import { deployCallWhitelist } from '@deploy/common/call-policy/CallWhitelist';
import { deployLibraries } from '@deploy/common/libraries';
import { deployRegistry } from '@deploy/common/registry/Registry';
import { MagniToken__mintInitialBalance, deployMagniToken } from '@deploy/common/token/MagniToken';
import { getContractAddress, getNamedSigner } from '@lib/address-book';

export async function main() {
  // 0. deploy ProxyAdmin
  await deployProxyAdmin(undefined);

  // 1. deploy libraries
  await deployLibraries();

  // 2. deploy Account
  await deployAccount({ weth: getContractAddress('MockWETH') });

  // 3. deploy {AccountFactory, Registry, CallWhitelist} - proxies then init
  await deployAccountFactory.deployImplAndProxyWithoutInit(undefined);
  await deployRegistry.deployImplAndProxyWithoutInit(undefined);
  await deployCallWhitelist.deployImplAndProxyWithoutInit(undefined);

  await deployAccountFactory.initProxy(undefined);
  await deployRegistry.initProxy(undefined);
  await deployCallWhitelist.initProxy(undefined);

  // 4. deploy MagniToken (mBTC, mCORE, mKAIA)
  await deployMagniToken.deployImplAndProxyWithInit({
    name: 'Magni BTC',
    symbol: 'mBTC',
    decimals: 8,
  });
  await deployMagniToken.deployImplAndProxyWithInit({
    name: 'Magni CORE',
    symbol: 'mCORE',
    decimals: 18,
  });
  await deployMagniToken.deployImplAndProxyWithInit({
    name: 'Magni KAIA',
    symbol: 'mKAIA',
    decimals: 18,
  });

  // extra: mint initial MagniToken balance to deployer
  await MagniToken__mintInitialBalance('MagniToken__mBTC', await getNamedSigner('deployer'), parseBTC('1000000'));
  await MagniToken__mintInitialBalance('MagniToken__mCORE', await getNamedSigner('deployer'), parseEther('100000000000'));
  await MagniToken__mintInitialBalance('MagniToken__mKAIA', await getNamedSigner('deployer'), parseEther('100000000000'));
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
