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

  // mBTC/USD
  await deployMockPriceOracle(
    {
      name: `mBTC_USD`,
      symbol: `mBTC_USD`,
      initialRate: parseUnits('100000', 18),
    },
    opts,
  );

  const MockPriceOracle2Params = [
    {
      name: 'mBTC_USDC',
      symbol: 'mBTC_USDC',
      oracle1: 'MockPriceOracle__mBTC_USD',
      oracle2: 'MockPriceOracle__USDC_USD',
      PRECISION1: parseUnits('1', 8),
      PRECISION2: parseUnits('1', 6),
      multiply: false,
    },
    {
      name: 'mBTC_BTC',
      symbol: 'mBTC_BTC',
      oracle1: 'MockPriceOracle__mBTC_USD',
      oracle2: 'MockPriceOracle__BTC_USD',
      PRECISION1: parseUnits('1', 8),
      PRECISION2: parseUnits('1', 8),
      multiply: false,
    },
    {
      name: 'mBTC_WETH',
      symbol: 'mBTC_WETH',
      oracle1: 'MockPriceOracle__mBTC_USD',
      oracle2: 'MockPriceOracle__WETH_USD',
      PRECISION1: parseUnits('1', 8),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
    },

    // MockLBTC - works as price oracle for LBTC/BTC
    // mBTC/LBTC = (mBTC/BTC) / (LBTC/BTC) = mBTC/LBTC
    {
      name: 'mBTC_LBTC',
      symbol: 'mBTC_LBTC',
      oracle1: 'MockPriceOracle2__mBTC_BTC',
      oracle2: 'MockLBTC',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
    },
    {
      name: 'mBTC_wstETH',
      symbol: 'mBTC_wstETH',
      oracle1: 'MockPriceOracle2__mBTC_WETH',
      oracle2: 'MockwstETH',
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: false,
    },
    {
      name: 'mBTC_lstBTC',
      symbol: 'mBTC_lstBTC',
      oracle1: 'MockPriceOracle2__mBTC_BTC',
      oracle2: 'MocklstBTC',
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
