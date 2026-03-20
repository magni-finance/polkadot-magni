import hre from 'hardhat';

import { deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { deployMockSTCoreAdapter } from '@deploy/common/instances/stcore/MockSTCoreAdapter';
import { deploySTCoreAdapterStorage } from '@deploy/common/instances/stcore/STCoreAdapterStorage';
import { Registry__updateCauldron } from '@deploy/common/registry/Registry';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';

// STCoreAdapterStorage / MockSTCoreAdapter / SimpleCauldron__stCORE
export async function main() {
  const mockDeployer = await getNamedSigner('mockDeployer');
  const deployer = await getNamedSigner('deployer');

  const as = await deploySTCoreAdapterStorage({
    stcoreMintValidator: await getNamedSigner('gov'), // mock earn can takes any address
  });
  hre.tracer.nameTags[await as.getAddress()] = `STCoreAdapterStorage`;

  const a = await deployMockSTCoreAdapter({
    adapterStorage: as,
  });
  hre.tracer.nameTags[await a.getAddress()] = `MockSTCoreAdapter`;

  const c = await deploySimpleCauldron.deployImplAndProxyWithInit(
    {
      suffix: `stCORE`,
      mTokenSymbol: 'mCORE',
      collateral: getContractAddress('MockstCORE'),
      feeTo: getEOAAddress('gov'),
      oracle: getContractAddress('MockPriceOracle2__mCORE_stCORE'),
      oracleData: '0x0000000000000000000000000000000000000000',
      INTEREST_PER_SECOND: '317097920',
      LIQUIDATION_MULTIPLIER: '100500',
      COLLATERIZATION_RATE: '98000', // 98%
      BORROW_OPENING_FEE: '0',
      adapter: await a.getAddress(),
    },
    { signer: deployer },
  );
  hre.tracer.nameTags[await c.proxy.getAddress()] = `SimpleCauldron_stCORE`;

  await Registry__updateCauldron(await c.proxy.getAddress(), true);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
