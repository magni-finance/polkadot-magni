import hre from 'hardhat';

import { CallWhitelist__setWhitelistedArray } from '@deploy/common/call-policy/CallWhitelist';
import { deploySTKAIAAdapter } from '@deploy/common/instances/liar-finance/STKAIAAdapter';
import { deploySTKAIAAdapterStorage } from '@deploy/common/instances/liar-finance/STKAIAAdapterStorage';
import { deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { Registry__updateCauldron } from '@deploy/common/registry/Registry';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';

export async function main() {
  const mockDeployer = await getNamedSigner('mockDeployer');
  const deployer = await getNamedSigner('deployer');

  const as = await deploySTKAIAAdapterStorage({
    initialOwner: await getNamedSigner('deployer'),
    stakeNode: await getNamedSigner('gov'), // mock earn can takes any address
  });
  const a = await deploySTKAIAAdapter({
    weth: getContractAddress('MockWKAIA'),
    stKAIA: getContractAddress('MockstKAIA'),
    adapterStorage: as,
  });
  hre.tracer.nameTags[await a.getAddress()] = `WGCKAIAAdapter`;

  const c = await deploySimpleCauldron.deployImplAndProxyWithInit(
    {
      suffix: `stKAIA`,
      mTokenSymbol: 'mKAIA',
      collateral: getContractAddress('MockstKAIA'),
      feeTo: getEOAAddress('gov'),
      oracle: getContractAddress('STKAIAPriceOracle'),
      oracleData: '0x0000000000000000000000000000000000000000',
      INTEREST_PER_SECOND: '317097920',
      LIQUIDATION_MULTIPLIER: '100500',
      COLLATERIZATION_RATE: '98000', // 98%
      BORROW_OPENING_FEE: '0',
      adapter: await a.getAddress(),
    },
    { signer: deployer },
  );
  hre.tracer.nameTags[await c.proxy.getAddress()] = `SimpleCauldron_stKAIA`;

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
