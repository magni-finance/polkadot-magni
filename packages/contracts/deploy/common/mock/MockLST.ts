import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish, isAddress } from 'ethers';

import { GenereateDeployTransactionFunctionType, getLibraryReferences } from '@deploy/utils';
import { createNonProxyContractDeployFunction } from '@deploy/utils';
import { getContractAddress } from '@lib';

// deployed contract name is like "MockWETH", "MockUSDC"
const CONTRACT_NAME = 'MockLST' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments = {
  name: string;
  symbol: string;
  asset: string | Addressable; // underlying asset contract name or address
  initialRate: BigNumberish;
  hourlyRate: BigNumberish;
  initialAssetBalance: BigNumberish;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  if (process.env.NODE_ENV !== 'test' && hre.network.name !== 'hardhat' && hre.network.name !== 'localhost' && !hre.network.name.includes('-testnet') && hre.network.name !== 'moonbase-alpha') {
    throw new Error('ERC20Mock can only be deployed on hardhat network');
  }

  let assetAddress = typeof params.asset === 'string' ? params.asset : await params.asset.getAddress();
  assetAddress = isAddress(assetAddress) ? assetAddress : getContractAddress(assetAddress);

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(
    params.name,
    params.symbol,
    assetAddress,
    params.initialRate,
    params.hourlyRate,
    params.initialAssetBalance,
  );
  return { contractName: `Mock${params.symbol}`, deployTransaction, factory };
};

export const deployMockLST = createNonProxyContractDeployFunction(_generateDeployTransaction);
