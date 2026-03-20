import { parseUnits } from 'ethers';

import { deployMockPriceOracle } from '@deploy/common/mock/MockPriceOracle';
import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

import { mockTokenDatas } from './000-basic-mocks';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  const MockPriceOracle2Params = [
    {
      name: 'mBTC_bfBTC',
      symbol: 'mBTC_bfBTC',
      oracle1: 'MockPriceOracle2__mBTC_BTC',
      oracle2: 'MockbfBTC',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
    },
  ];

  for (const params of MockPriceOracle2Params) {
    await deployMockPriceOracle2(params, opts);
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
