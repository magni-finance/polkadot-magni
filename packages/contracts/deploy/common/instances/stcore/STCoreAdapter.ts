import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getContractAddress } from '@lib';

const CONTRACT_NAME = 'STCoreAdapter' as const;

type DeployArguments = {
  weth: string | Addressable;
  stcore: string | Addressable;
  earn: string | Addressable;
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
    params.weth, // weth_
    params.stcore, // stcore_
    params.earn, // earn_
    params.adapterStorage, // adapterStorage_
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deploySTCoreAdapter = createNonProxyContractDeployFunction(_generateDeployTransaction);
