import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getNamedSigner } from '@lib';

const CONTRACT_NAME = 'STCoreAdapterStorage' as const;

type DeployArguments = {
  stcoreMintValidator: string | Addressable;
};

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const deployer = await getNamedSigner('deployer');
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(
    deployer.address, // initialOwner_
    params.stcoreMintValidator, // stcoreMintValidator_
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deploySTCoreAdapterStorage = createNonProxyContractDeployFunction(_generateDeployTransaction);
