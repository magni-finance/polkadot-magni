import hre, { ethers } from 'hardhat';

import { parseUnits } from 'ethers';

import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

import { TEST_ACCOUNTS } from '../hardhat/_test-accounts';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  const MockstKAIA = await ethers.getContractAt('MockstKAIA', getContractAddress('MockstKAIA'));
  const shares = parseUnits('10000000', 18);
  const assets = await MockstKAIA.getRatioNativeTokenByStakingToken(shares);

  // use mintMany... if possible
  // hre.tracer.enabled && hre.tracer.ignoreNext;
  // await MockstKAIA.connect(opts.signer).stakeForMany(TEST_ACCOUNTS, { value: assets * BigInt(TEST_ACCOUNTS.length) });
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
