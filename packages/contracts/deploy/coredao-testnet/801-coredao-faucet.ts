import { ethers } from 'hardhat';

import { parseUnits } from 'ethers';

import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

import { TEST_ACCOUNTS } from '../hardhat/_test-accounts';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  const mockEarnContract = await ethers.getContractAt('MockEarn', getContractAddress('MockEarn'));
  const amount = parseUnits('10000000000', 18);
  const tx = await mockEarnContract.connect(opts.signer).mintMany(TEST_ACCOUNTS, amount);
  console.log(`mintMany: ${tx.hash}`);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
