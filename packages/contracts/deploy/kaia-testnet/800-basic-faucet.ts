import { ethers } from 'hardhat';

import { parseEther, parseUnits } from 'ethers';

import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';
import { setBalance } from '@nomicfoundation/hardhat-network-helpers';
import { setERC20Balance } from '@test/utils';

import { TEST_ACCOUNTS } from '../hardhat/_test-accounts';
import { mockLSTDatas, mockTokenDatas } from './000-basic-mocks';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  const canSetBalance = await setBalance('0x0000000000000000000000000000000000000001', 1)
    .then(() => true)
    .catch(() => false);

  console.log('canSetBalance', canSetBalance);

  for (const mockTokenData of [...mockTokenDatas, ...mockLSTDatas]) {
    const contractName = mockTokenData.name.replace('Mocked ', 'Mock');
    const contractAddress = getContractAddress(contractName);
    const MockERC20 = await ethers.getContractAt('MockERC20', contractAddress);
    const decimals = await MockERC20.decimals();
    const amount = parseUnits('10000000000', decimals);

    if (!canSetBalance) {
      const tx = await MockERC20.connect(opts.signer).mintMany(TEST_ACCOUNTS, amount);
      console.log(`mintMany: ${tx.hash}`);
    } else {
      // set test account balance
      for (const account of TEST_ACCOUNTS) {
        await setERC20Balance(contractAddress, account, amount, 0);
      }
    }
  }

  if (canSetBalance) {
    for (const account of [...TEST_ACCOUNTS]) {
      await setBalance(account, parseEther('10000000000'));
    }
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
