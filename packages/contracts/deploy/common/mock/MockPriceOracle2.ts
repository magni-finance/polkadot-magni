import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish, isAddress } from 'ethers';

import { GenereateDeployTransactionFunctionType, getLibraryReferences } from '@deploy/utils';
import { createNonProxyContractDeployFunction } from '@deploy/utils';
import { getContractAddress } from '@lib';

const CONTRACT_NAME = 'MockPriceOracle2' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

export type DeployArguments = {
  name: string;
  symbol: string;
  oracle1: string | Addressable;
  oracle2: string | Addressable;
  PRECISION1: BigNumberish;
  PRECISION2: BigNumberish;
  multiply: boolean;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  if (process.env.NODE_ENV !== 'test' && hre.network.name !== 'hardhat' && hre.network.name !== 'localhost' && !hre.network.name.includes('-testnet') && hre.network.name !== 'moonbase-alpha') {
    throw new Error('ERC20Mock can only be deployed on hardhat network');
  }

  let oracle1Address = typeof params.oracle1 === 'string' ? params.oracle1 : await params.oracle1.getAddress();
  let oracle2Address = typeof params.oracle2 === 'string' ? params.oracle2 : await params.oracle2.getAddress();
  oracle1Address = isAddress(oracle1Address) ? oracle1Address : getContractAddress(oracle1Address);
  oracle2Address = isAddress(oracle2Address) ? oracle2Address : getContractAddress(oracle2Address);

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(
    params.name,
    params.symbol,
    oracle1Address,
    oracle2Address,
    params.PRECISION1,
    params.PRECISION2,
    params.multiply,
  );
  return { contractName: `${CONTRACT_NAME}__${params.symbol}`, deployTransaction, factory };
};

export const deployMockPriceOracle2 = createNonProxyContractDeployFunction(_generateDeployTransaction);
