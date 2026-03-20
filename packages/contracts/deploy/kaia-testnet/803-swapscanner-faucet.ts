import { ethers } from 'hardhat';

import { parseUnits } from 'ethers';

import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

import { TEST_ACCOUNTS } from '../hardhat/_test-accounts';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  // Get the gcKLAYV2 contract
  const MockgcKAIA = await ethers.getContractAt('MockLST', getContractAddress('MockgcKAIA'));
  const MockwgcKAIA = await ethers.getContractAt('MockLST', getContractAddress('MockwgcKAIA'));

  // Stake KLAY to mint gcKLAY tokens for test accounts (10M gcKLAY each)
  const amount = parseUnits('10000000', 18);

  await MockgcKAIA.connect(opts.signer).mintMany(TEST_ACCOUNTS, amount);
  await MockwgcKAIA.connect(opts.signer).mintMany(TEST_ACCOUNTS, amount);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
