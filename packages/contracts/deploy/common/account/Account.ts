import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { getTokenAddress } from '@lib/address-book';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '../../utils';

const CONTRACT_NAME = 'Account' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments = { weth?: string | Addressable };

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(
    params?.weth ?? getTokenAddress('WETH'), // _weth
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployAccount = createNonProxyContractDeployFunction(_generateDeployTransaction);

// when execute with `npx hardhat run deploy/common/facets/DVXBorrowingFees.ts`
if (typeof require !== 'undefined' && require.main === module) {
  // TODO: deploy new account impl and replace the old one
}
