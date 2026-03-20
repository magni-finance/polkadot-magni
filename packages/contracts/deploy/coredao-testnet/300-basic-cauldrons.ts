import hre from 'hardhat';

import { parseUnits } from 'ethers';

import { deployERC4626Adapter } from '@deploy/common/instances/erc4626/ERC4626Adapter';
import { DeployArguments as ERC4626CauldronDeployArguments, deployERC4626Cauldron } from '@deploy/common/instances/erc4626/ERC4626Cauldron';
import { DeployArguments as MockERC4626StrategyDeployArguments, deployMockERC4626Strategy } from '@deploy/common/instances/erc4626/MockERC4626Strategy';
import { deploySimpleAdapter } from '@deploy/common/instances/simple/SimpleAdapter';
import { DeployArguments as SimpleCauldronDeployArguments, deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import {
  DeployArguments as MockSmartChefStrategyDeployArguments,
  deployMockSmartChefStrategy,
} from '@deploy/common/instances/smart-chef/MockSmartChefStrategy';
import { deploySmartChefAdapter } from '@deploy/common/instances/smart-chef/SmartChefAdapter';
import { DeployArguments as SmartChefCauldronDeployArguments, deploySmartChefCauldron } from '@deploy/common/instances/smart-chef/SmartChefCauldron';
import { Registry__updateCauldron } from '@deploy/common/registry/Registry';
import { getContractAddress, getEOAAddress, getNamedSigner, waitTxWithoutLogging } from '@lib';

export async function main() {
  const mockDeployer = await getNamedSigner('mockDeployer');
  const deployer = await getNamedSigner('deployer');

  // 3. deploy {SimpleCauldron}
  const MockSimpleParams: {
    cauldronParams: Omit<SimpleCauldronDeployArguments, 'strategy' | 'adapter'>;
  }[] = [
    {
      cauldronParams: {
        suffix: `LBTC`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockLBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_LBTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
    },
    {
      cauldronParams: {
        suffix: `lstBTC`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MocklstBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_lstBTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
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
        weth: getContractAddress('MockWCORE'),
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
