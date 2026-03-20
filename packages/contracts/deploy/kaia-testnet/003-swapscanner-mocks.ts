import { parseUnits } from 'ethers';

import { deployMockERC20 } from '@deploy/common/mock/MockERC20';
import { deployMockLST } from '@deploy/common/mock/MockLST';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  // deploy MockgcKAIA
  await deployMockERC20(
    {
      name: 'Mocked gcKAIA',
      symbol: 'gcKAIA',
      decimals: 18,
    },
    opts,
  );
  // deploy MockwgcKAIA
  await deployMockLST(
    {
      name: 'Mocked wgcKAIA',
      symbol: 'wgcKAIA',
      asset: 'MockgcKAIA',
      initialRate: parseUnits('1.16', 18),
      hourlyRate: parseUnits('0.07', 18) / 365n / 24n, // ~7% APR
      initialAssetBalance: parseUnits('10000000000', 18),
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
