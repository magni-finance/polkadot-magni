import { ethers } from 'hardhat';

import { parseUnits } from 'ethers';

import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

import { TEST_ACCOUNTS } from '../hardhat/_test-accounts';
import { mockLSTDatas, mockTokenDatas } from './000-basic-mocks';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  // Polkadot testnet: setBalance is not supported (REVM), use mintMany directly
  for (const mockTokenData of [...mockTokenDatas, ...mockLSTDatas]) {
    const contractName = mockTokenData.name.replace('Mocked ', 'Mock');
    const contractAddress = getContractAddress(contractName);
    const MockERC20 = await ethers.getContractAt('MockERC20', contractAddress);
    const decimals = await MockERC20.decimals();
    const amount = parseUnits('10000000000', decimals);

    const tx = await MockERC20.connect(opts.signer).mintMany(TEST_ACCOUNTS, amount);
    console.log(`mintMany ${contractName}: ${tx.hash}`);
    await tx.wait();
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
