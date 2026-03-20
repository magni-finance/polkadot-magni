import hre from 'hardhat';

import { CallWhitelist__setWhitelistedArray } from '@deploy/common/call-policy/CallWhitelist';
import { deploySimpleAdapter } from '@deploy/common/instances/simple/SimpleAdapter';
import { deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { Registry__updateCauldron } from '@deploy/common/registry/Registry';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';

export async function main() {
  const mockDeployer = await getNamedSigner('mockDeployer');
  const deployer = await getNamedSigner('deployer');

  const a = await deploySimpleAdapter({
    suffix: `wgcKAIA`,
    weth: getContractAddress('MockWKAIA'),
    asset: getContractAddress('MockwgcKAIA'),
  });
  hre.tracer.nameTags[await a.getAddress()] = `SimpleAdapter_wgcKAIA`;

  const c = await deploySimpleCauldron.deployImplAndProxyWithInit(
    {
      suffix: `wgcKAIA`,
      mTokenSymbol: 'mKAIA',
      collateral: getContractAddress('MockwgcKAIA'),
      feeTo: getEOAAddress('gov'),
      oracle: getContractAddress('MockPriceOracle2__mKAIA_wgcKAIA'),
      oracleData: '0x0000000000000000000000000000000000000000',
      INTEREST_PER_SECOND: '317097920',
      LIQUIDATION_MULTIPLIER: '100500',
      COLLATERIZATION_RATE: '98000', // 98%
      BORROW_OPENING_FEE: '0',
      adapter: await a.getAddress(),
    },
    { signer: deployer },
  );
  hre.tracer.nameTags[await c.proxy.getAddress()] = `SimpleCauldron_wgcKAIA`;

  await Registry__updateCauldron(await c.proxy.getAddress(), true);

  await CallWhitelist__setWhitelistedArray(a, [a.getFunction('deposit').fragment.selector], 2n /* no check */);
  await CallWhitelist__setWhitelistedArray(a, [a.getFunction('redeem').fragment.selector], 1n /* check solvency */);
  await CallWhitelist__setWhitelistedArray(c.contract, [c.contract.getFunction('borrow').fragment.selector], 1n /* check solvency */);
  await CallWhitelist__setWhitelistedArray(c.contract, [c.contract.getFunction('repay').fragment.selector], 1n /* check solvency */);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
