import hre, { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, getLibraryReferences } from '@deploy/utils';
import { createNonProxyContractDeployFunction } from '@deploy/utils';

const CONTRACT_NAME = 'MockstKAIA' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments = undefined;

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async () => {
  if (process.env.NODE_ENV !== 'test' && hre.network.name !== 'hardhat' && hre.network.name !== 'localhost' && !hre.network.name.includes('-testnet')) {
    throw new Error('MockSTKAIA can only be deployed on hardhat network');
  }

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployMockstKAIA = createNonProxyContractDeployFunction(_generateDeployTransaction);
