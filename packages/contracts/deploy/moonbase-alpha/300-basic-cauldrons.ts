import hre from 'hardhat';

import { deploySimpleAdapter } from '@deploy/common/instances/simple/SimpleAdapter';
import { DeployArguments as SimpleCauldronDeployArguments, deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { Registry__updateCauldron } from '@deploy/common/registry/Registry';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';

export async function main() {
  const deployer = await getNamedSigner('deployer');

  const MockSimpleParams: {
    cauldronParams: Omit<SimpleCauldronDeployArguments, 'strategy' | 'adapter'>;
  }[] = [
    {
      cauldronParams: {
        suffix: 'xcvDOT',
        mTokenSymbol: 'mDOT',
        collateral: getContractAddress('MockxcvDOT'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mDOT_xcvDOT'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920', // ~1% APR
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
    },
    {
      cauldronParams: {
        suffix: 'xcLDOT',
        mTokenSymbol: 'mDOT',
        collateral: getContractAddress('MockxcLDOT'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mDOT_xcLDOT'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920', // ~1% APR
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
    },
  ];

  for (const params of MockSimpleParams) {
    const a = await deploySimpleAdapter(
      {
        suffix: params.cauldronParams.suffix,
        weth: getContractAddress('MockxcDOT'),
        asset: params.cauldronParams.collateral,
      },
      { signer: deployer },
    );
    hre.tracer.nameTags[await a.getAddress()] = `SimpleAdapter_${params.cauldronParams.suffix}`;

    const c = await deploySimpleCauldron.deployImplAndProxyWithInit({ ...params.cauldronParams, adapter: await a.getAddress() }, { signer: deployer });
    hre.tracer.nameTags[await c.proxy.getAddress()] = `SimpleCauldron_${params.cauldronParams.suffix}`;

    await Registry__updateCauldron(await c.proxy.getAddress(), true);
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
