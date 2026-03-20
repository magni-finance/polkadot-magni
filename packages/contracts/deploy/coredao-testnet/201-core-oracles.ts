import { parseUnits } from 'ethers';

import { deploySTCorePriceOracle } from '@deploy/common/instances/stcore/STCorePriceOracle';
import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };
  await deploySTCorePriceOracle({ stCORE: getContractAddress('MockstCORE') }, opts); // stCORE/CORE
  await deployMockPriceOracle2(
    {
      name: 'mCORE_stCORE',
      symbol: 'mCORE_stCORE',
      oracle1: '0x0000000000000000000000000000000000000001', // sentinel (1.0)
      oracle2: 'STCorePriceOracle',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false, // 1.0 / stCORE/CORE = CORE/stCORE = mCORE/stCORE
    },
    opts,
  );
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
