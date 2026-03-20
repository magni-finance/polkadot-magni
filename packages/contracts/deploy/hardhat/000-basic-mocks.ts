import { parseEther, parseUnits } from 'ethers';

import { parseBTC } from '@IHB1-Foundation/magni-common';
import { deployMockERC20 } from '@deploy/common/mock/MockERC20';
import { deployMockLST } from '@deploy/common/mock/MockLST';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export const mockTokenDatas: {
  name: string;
  symbol: string;
  decimals: number;
  initialRate: bigint; // initial rate of MockPriceOracle.sol (symbol/USD)
}[] = [
  {
    name: 'Mocked WETH',
    symbol: 'WETH',
    decimals: 18,
    initialRate: parseUnits('2000', 18),
  },
  {
    name: 'Mocked DAI',
    symbol: 'DAI',
    decimals: 18,
    initialRate: parseUnits('1', 18),
  },
  {
    name: 'Mocked USDC',
    symbol: 'USDC',
    decimals: 6,
    initialRate: parseUnits('1', 18),
  },
  {
    name: 'Mocked BTC',
    symbol: 'BTC',
    decimals: 8,
    initialRate: parseUnits('100000', 18),
  },
  {
    name: 'Mocked WCORE',
    symbol: 'WCORE',
    decimals: 18,
    initialRate: parseUnits('0.5', 18),
  },
  {
    name: 'Mocked WKAIA',
    symbol: 'WKAIA',
    decimals: 18,
    initialRate: parseUnits('0.15', 18),
  },
];

export const mockLSTDatas: {
  name: string;
  symbol: string;
  asset: string; // underlying asset contract name
  initialRate: bigint; // initial rate of MockPriceOracle.sol (symbol/USD)
  hourlyRate: bigint; // interest rate per hour (1e18)
  initialAssetBalance: bigint; // initial balance to mint
}[] = [
  {
    name: 'Mocked LBTC',
    symbol: 'LBTC',
    asset: 'MockBTC',
    initialRate: parseUnits('1.01', 18),
    hourlyRate: parseUnits('0.07', 18) / 365n / 24n, // ~7% APR
    initialAssetBalance: parseBTC('10000000000'),
  },
  {
    name: 'Mocked wstETH',
    symbol: 'wstETH',
    asset: 'MockWETH',
    initialRate: parseUnits('1.01', 18),
    hourlyRate: parseUnits('0.07', 18) / 365n / 24n, // ~7% APR
    initialAssetBalance: parseEther('10000000000'),
  },
  {
    name: 'Mocked lstBTC',
    symbol: 'lstBTC',
    asset: 'MockBTC',
    initialRate: parseUnits('1.02', 18),
    hourlyRate: parseUnits('0.07', 18) / 365n / 24n, // ~7% APR
    initialAssetBalance: parseBTC('10000000000'),
  },
];

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  for (const mockTokenData of mockTokenDatas) {
    await deployMockERC20(mockTokenData, opts);
  }

  for (const mockLSTData of mockLSTDatas) {
    await deployMockLST(mockLSTData, opts);
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
