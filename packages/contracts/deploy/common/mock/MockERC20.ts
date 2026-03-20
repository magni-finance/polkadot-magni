import hre, { ethers } from 'hardhat';

import { GenereateDeployTransactionFunctionType, getLibraryReferences } from '@deploy/utils';
import { createNonProxyContractDeployFunction } from '@deploy/utils';

// deployed contract name is like "MockWETH", "MockUSDC"
const CONTRACT_NAME = 'MockERC20' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments = { name: string; symbol: string; decimals: number };

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  if (process.env.NODE_ENV !== 'test' && hre.network.name !== 'hardhat' && hre.network.name !== 'localhost' && !hre.network.name.includes('-testnet') && hre.network.name !== 'moonbase-alpha') {
    throw new Error('ERC20Mock can only be deployed on hardhat network');
  }

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(params.name, params.symbol, params.decimals);
  return { contractName: `Mock${params.symbol}`, deployTransaction, factory };
};

export const deployMockERC20 = createNonProxyContractDeployFunction(_generateDeployTransaction);
