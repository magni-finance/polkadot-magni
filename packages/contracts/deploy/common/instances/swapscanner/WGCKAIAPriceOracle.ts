import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'WGCKAIAPriceOracle' as const;

type DeployArguments = {
  wgcKAIA: string | Addressable;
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
    params.wgcKAIA, // _wgcKAIA
  );
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployWGCKAIAPriceOracle = createNonProxyContractDeployFunction(_generateDeployTransaction);
