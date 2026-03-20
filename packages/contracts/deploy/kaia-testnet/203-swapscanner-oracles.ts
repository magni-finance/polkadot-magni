import hre from 'hardhat';

import { parseUnits } from 'ethers';

import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  for (const params of [
    {
      name: 'mKAIA_wgcKAIA',
      symbol: 'mKAIA_wgcKAIA',
      oracle1: '0x0000000000000000000000000000000000000001', // sentinel (return 1.0)
      oracle2: 'MockwgcKAIA', // wgcKAIA/KAIA
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false, // 1.0 / wgcKAIA/KAIA = KAIA/wgcKAIA = mKAIA/wgcKAIA
    },
  ]) {
    const po = await deployMockPriceOracle2(params, opts);
    hre.tracer.nameTags[await po.getAddress()] = `MockPriceOracle2__${params.symbol}`;
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
