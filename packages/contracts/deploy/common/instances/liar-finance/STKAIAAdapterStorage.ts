import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getContractAddress } from '@lib';

const CONTRACT_NAME = 'STKAIAAdapterStorage' as const;

type DeployArguments = {
  initialOwner: string | Addressable;
  stakeNode: string | Addressable;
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
    params.initialOwner, // initialOwner_
    params.stakeNode, // stakeNode_
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deploySTKAIAAdapterStorage = createNonProxyContractDeployFunction(_generateDeployTransaction);