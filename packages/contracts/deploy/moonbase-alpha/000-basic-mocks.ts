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
    name: 'Mocked xcDOT',
    symbol: 'xcDOT',
    decimals: 18,
    initialRate: parseUnits('8', 18), // DOT ~$8
  },
  {
    name: 'Mocked xcBTC',
    symbol: 'xcBTC',
    decimals: 8,
    initialRate: parseUnits('100000', 18), // BTC ~$100000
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
    name: 'Mocked xcvDOT',
    symbol: 'xcvDOT',
    asset: 'MockxcDOT',
    initialRate: parseUnits('1.05', 18), // 1 xcvDOT = 1.05 xcDOT (Bifrost liquid staking)
    hourlyRate: parseUnits('0.05', 18) / 365n / 24n, // ~5% APR
    initialAssetBalance: parseEther('10000000000'),
  },
  {
    name: 'Mocked xcLDOT',
    symbol: 'xcLDOT',
    asset: 'MockxcDOT',
    initialRate: parseUnits('1.03', 18), // 1 xcLDOT = 1.03 xcDOT (Acala liquid DOT)
    hourlyRate: parseUnits('0.03', 18) / 365n / 24n, // ~3% APR
    initialAssetBalance: parseEther('10000000000'),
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
