import { parseUnits } from 'ethers';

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
}[] = [];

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
