import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish } from 'ethers';

import { GenereateDeployTransactionFunctionType, getLibraryReferences } from '@deploy/utils';
import { createNonProxyContractDeployFunction } from '@deploy/utils';

const CONTRACT_NAME = 'GenericPriceOracle' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments = {
  name: string;
  symbol: string;
  mTokenFeed: string | Addressable;
  feed1: string | Addressable;
  feed2: string | Addressable;
  OracleType__mTokenFeed: BigNumberish;
  OracleType__feed1: BigNumberish;
  OracleType__feed2: BigNumberish;
  PRECISION__mTokenFeed: BigNumberish;
  PRECISION__feed1: BigNumberish;
  PRECISION__feed2: BigNumberish;
  PRECISION: BigNumberish;
  dir1: BigNumberish;
  dir2: BigNumberish;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  if (process.env.NODE_ENV !== 'test' && hre.network.name !== 'hardhat' && hre.network.name !== 'localhost' && !hre.network.name.includes('-testnet')) {
    throw new Error('ERC20Mock can only be deployed on hardhat network');
  }

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(params);
  return { contractName: `${CONTRACT_NAME}__${params.symbol}`, deployTransaction, factory };
};

export const deployGenericPriceOracle = createNonProxyContractDeployFunction(_generateDeployTransaction);
