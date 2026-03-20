import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish, ZeroAddress, isAddress } from 'ethers';

import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createTransparentProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { getContractAddress, getEOAAddress } from '@lib/address-book';
import { SimpleCauldronInterface } from '@typechain-types/artifacts/contracts/instances/simple/SimpleCauldron';

const CONTRACT_NAME = 'SimpleCauldron' as const;

export type DeployArguments = {
  suffix: string;

  mTokenSymbol: string;
  collateral: string;
  // strategy: string; // NOTE: Always same to collateral
  adapter: string;
  feeTo: string;
  oracle: string;
  oracleData: string;
  INTEREST_PER_SECOND: BigNumberish;
  LIQUIDATION_MULTIPLIER: BigNumberish;
  COLLATERIZATION_RATE: BigNumberish;
  BORROW_OPENING_FEE: BigNumberish;
};

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(getContractAddress(`MagniToken__${params.mTokenSymbol}`));
  return { contractName: `${CONTRACT_NAME}__${params.suffix}`, commonName: `${CONTRACT_NAME}__${params.mTokenSymbol}`, deployTransaction, factory };
};

const _generateInitializeData: GenerateInitializeDataFunctionType<DeployArguments> = async (params) => {
  if (!params) throw new Error('params: DeployArguments is required');

  const factory = await createFactory();

  return (factory.interface as SimpleCauldronInterface).encodeFunctionData('initialize', [
    {
      ...params,
      owner: getEOAAddress('deployer'), // owner
      registry: getContractAddress('Registry'), // registry
      strategy: params.collateral, // strategy is always same to collateral
    },
  ]);
};

// SimpleCauldron should be deployed as multi-collateral token
export const deploySimpleCauldron = createTransparentProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData, {
  useCommonName: true,
});
