import { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'ERC4626Adapter' as const;

type DeployArguments = {
  suffix: string; // contract name suffix
  weth: string | Addressable;
  erc4626: string | Addressable;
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
    params.erc4626, // erc4626
  );
  return { contractName: `${CONTRACT_NAME}__${params.suffix}`, deployTransaction, factory };
};

export const deployERC4626Adapter = createNonProxyContractDeployFunction(_generateDeployTransaction);
