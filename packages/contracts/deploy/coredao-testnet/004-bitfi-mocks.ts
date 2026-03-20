import { parseUnits } from 'ethers';

import { deployMockERC20 } from '@deploy/common/mock/MockERC20';
import { deployMockLST } from '@deploy/common/mock/MockLST';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  // deploy MockbfBTC
  await deployMockLST(
    {
      name: 'Mocked bfBTC',
      symbol: 'bfBTC',
      asset: 'MockBTC',
      initialRate: parseUnits('1.04', 18),
      hourlyRate: parseUnits('0.04', 18) / 365n / 24n, // ~4% APR
      initialAssetBalance: parseUnits('10000000000', 8),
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
