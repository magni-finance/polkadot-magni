import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish } from 'ethers';

import { GenereateDeployTransactionFunctionType, getLibraryReferences } from '@deploy/utils';
import { createNonProxyContractDeployFunction } from '@deploy/utils';

const CONTRACT_NAME = 'MockERC4626Strategy' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

export type DeployArguments = {
  suffix: string;
  asset: string | Addressable;
  name: string;
  symbol: string;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  if (process.env.NODE_ENV !== 'test' && hre.network.name !== 'hardhat' && hre.network.name !== 'localhost' && !hre.network.name.includes('-testnet')) {
    throw new Error('MockERC4626Strategy can only be deployed on hardhat network');
  }

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(
    params.asset, // _asset
    params.name, // _name
    params.symbol, // _symbol
  );
  return { contractName: `${CONTRACT_NAME}__${params.suffix}`, deployTransaction, factory };
};

export const deployMockERC4626Strategy = createNonProxyContractDeployFunction(_generateDeployTransaction);
