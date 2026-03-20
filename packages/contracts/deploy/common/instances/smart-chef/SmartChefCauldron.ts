import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish } from 'ethers';

import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createTransparentProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { getContractAddress, getEOAAddress } from '@lib/address-book';
import { SmartChefCauldronInterface } from '@typechain-types/artifacts/contracts/instances/smart-chef/SmartChefCauldron';

const CONTRACT_NAME = 'SmartChefCauldron' as const;

export type DeployArguments = {
  suffix: string;

  mTokenSymbol: string;
  collateral: string;
  strategy: string;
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

  return (factory.interface as SmartChefCauldronInterface).encodeFunctionData('initialize', [
    {
      ...params,
      registry: getContractAddress('Registry'), // registry
      owner: getEOAAddress('deployer'), // owner
    },
  ]);
};

// SmartChefCauldron should be deployed as multi-collateral token
export const deploySmartChefCauldron = createTransparentProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData, {
  useCommonName: true,
});
