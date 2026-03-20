import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'STCorePriceOracle' as const;

type DeployArguments = {
  stCORE: string | Addressable;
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
    params.stCORE, // _stCORE
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deploySTCorePriceOracle = createNonProxyContractDeployFunction(_generateDeployTransaction);
