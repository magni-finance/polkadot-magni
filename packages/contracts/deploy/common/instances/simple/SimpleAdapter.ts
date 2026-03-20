import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'SimpleAdapter' as const;

type DeployArguments = {
  suffix: string; // contract name suffix
  weth: string | Addressable;
  asset: string | Addressable; // SimpleAdapter#ERC20#asset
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
    params.weth, // weth
    params.asset,
  );
  return { contractName: `${CONTRACT_NAME}__${params.suffix}`, deployTransaction, factory };
};

export const deploySimpleAdapter = createNonProxyContractDeployFunction(_generateDeployTransaction);
