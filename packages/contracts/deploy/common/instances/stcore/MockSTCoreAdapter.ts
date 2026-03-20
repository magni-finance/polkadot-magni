import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getContractAddress } from '@lib';

const CONTRACT_NAME = 'MockSTCoreAdapter' as const;

type DeployArguments = {
  adapterStorage: string | Addressable;
};

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(
    getContractAddress('MockWCORE'), // weth_, should be a mock
    getContractAddress('MockstCORE'), // stcore_, should be a mock
    getContractAddress('MockEarn'), // earn_, should be a mock
    params.adapterStorage, // adapterStorage_
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployMockSTCoreAdapter = createNonProxyContractDeployFunction(_generateDeployTransaction);
