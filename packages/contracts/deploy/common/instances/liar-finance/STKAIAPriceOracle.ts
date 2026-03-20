import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'STKAIAPriceOracle' as const;

type DeployArguments = {
  stKAIA: string | Addressable;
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
    params.stKAIA, // _stKAIA
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deploySTKAIAPriceOracle = createNonProxyContractDeployFunction(_generateDeployTransaction);