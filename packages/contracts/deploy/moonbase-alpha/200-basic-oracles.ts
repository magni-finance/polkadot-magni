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

  // MockPriceOracle for base tokens (WDOT/USD, BTC/USD)
  for (const mockTokenData of mockTokenDatas) {
    await deployMockPriceOracle(
      {
        name: `MockPriceOracle__${mockTokenData.symbol}/USD`,
        symbol: `${mockTokenData.symbol}_USD`,
        initialRate: mockTokenData.initialRate,
      },
      opts,
    );
  }

  // mDOT/USD (1:1 with DOT initially)
  await deployMockPriceOracle(
    {
      name: 'mDOT_USD',
      symbol: 'mDOT_USD',
      initialRate: parseUnits('8', 18), // mDOT ~$8 (same as DOT)
    },
    opts,
  );

  // MockPriceOracle2: mDOT/xcDOT = (mDOT/USD) / (xcDOT/USD)
  await deployMockPriceOracle2(
    {
      name: 'mDOT_xcDOT',
      symbol: 'mDOT_xcDOT',
      oracle1: 'MockPriceOracle__mDOT_USD',
      oracle2: 'MockPriceOracle__xcDOT_USD',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
    },
    opts,
  );

  // MockPriceOracle2: mDOT/xcvDOT = (mDOT/xcDOT) / (xcvDOT/xcDOT)
  // MockxcvDOT is the LST contract which implements the oracle interface for its exchange rate
  await deployMockPriceOracle2(
    {
      name: 'mDOT_xcvDOT',
      symbol: 'mDOT_xcvDOT',
      oracle1: 'MockPriceOracle2__mDOT_xcDOT',
      oracle2: 'MockxcvDOT',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
    },
    opts,
  );

  // MockPriceOracle2: mDOT/xcLDOT = (mDOT/xcDOT) / (xcLDOT/xcDOT)
  await deployMockPriceOracle2(
    {
      name: 'mDOT_xcLDOT',
      symbol: 'mDOT_xcLDOT',
      oracle1: 'MockPriceOracle2__mDOT_xcDOT',
      oracle2: 'MockxcLDOT',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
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
