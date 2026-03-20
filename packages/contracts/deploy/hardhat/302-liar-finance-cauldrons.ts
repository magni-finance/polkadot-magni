import hre from 'hardhat';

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
  const sta = await deploySTKAIAAdapter({
    weth: getContractAddress('MockWETH'),
    stKAIA: getContractAddress('MockstKAIA'),
    adapterStorage: as,
  });
  hre.tracer.nameTags[await sta.getAddress()] = `WGCKAIAAdapter`;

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
      adapter: await sta.getAddress(),
    },
    { signer: deployer },
  );
  hre.tracer.nameTags[await c.proxy.getAddress()] = `SimpleCauldron_stKAIA`;

  await Registry__updateCauldron(await c.proxy.getAddress(), true);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
