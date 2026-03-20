import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish, isAddress } from 'ethers';

import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createTransparentProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { getContractAddress, getEOAAddress } from '@lib/address-book';
import { ERC4626CauldronInterface } from '@typechain-types/artifacts/contracts/instances/erc4626/ERC4626Cauldron';

const CONTRACT_NAME = 'ERC4626Cauldron' as const;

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

  return (factory.interface as ERC4626CauldronInterface).encodeFunctionData('initialize', [
    {
      ...params,
      owner: getEOAAddress('deployer'), // owner
      registry: getContractAddress('Registry'), // registry
    },
  ]);
};

// ERC4626Cauldron should be deployed as multi-collateral token
export const deployERC4626Cauldron = createTransparentProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData, {
  useCommonName: true,
});
