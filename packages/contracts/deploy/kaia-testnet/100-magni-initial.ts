import { parseEther } from 'ethers';

import { parseBTC } from '@IHB1-Foundation/magni-common';
import SWAPSCANNER_TESTNET_ADDRESSES from '@data/kaia-testnet/swapscanner.json';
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
  await deployAccount({ weth: getContractAddress('MockWKAIA') });

  // 3. deploy {AccountFactory, Registry, CallWhitelist} - proxies then init
  await deployAccountFactory.deployImplAndProxyWithoutInit(undefined);
  await deployRegistry.deployImplAndProxyWithoutInit(undefined);
  await deployCallWhitelist.deployImplAndProxyWithoutInit(undefined);

  await deployAccountFactory.initProxy(undefined);
  await deployRegistry.initProxy(undefined);
  await deployCallWhitelist.initProxy(undefined);

  // 4. deploy MagniKAIA (mKAIA)
  const mToken = await deployMagniToken.deployImplAndProxyWithInit({
    name: 'Magni KAIA',
    symbol: 'mKAIA',
    decimals: 18,
  });

  // extra: mint initial MagniToken balance to deployer
  await MagniToken__mintInitialBalance('MagniToken__mKAIA', await getNamedSigner('deployer'), parseEther('1000000'));
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
