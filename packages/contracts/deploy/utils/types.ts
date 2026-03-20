import { ContractDeployTransaction, ContractFactory } from 'ethers';

import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export interface ContractDeployFunctionOpts {
  force?: boolean;
  signer?: SignerWithAddress;
}

export interface ProxyContractDeployFunctionOpts {
  upgrade?: boolean;
  upgradeToAndCallData?: string; // data for `upgradeToAndCall`. if undefined, use `upgradeTo`
  signer?: SignerWithAddress;
}

export type GenereateDeployTransactionFunctionReturnType = {
  contractName: string;
  commonName?: string;
  deployTransaction: ContractDeployTransaction;
  factory: ContractFactory;
};

export type GenereateDeployTransactionFunctionType<DeployArguments> =
  | ((args: DeployArguments) => GenereateDeployTransactionFunctionReturnType)
  | ((args: DeployArguments) => Promise<GenereateDeployTransactionFunctionReturnType>)
  | GenereateDeployTransactionFunctionReturnType;

export type GenerateInitializeDataFunctionReturnType =
  // for single initialize data
  | string
  | Promise<string>
  // for multiple initialize data (e.g. multiple facets)
  | string[]
  | Promise<string[]>;

export type GenerateInitializeDataFunctionType<DeployArguments> = (args: DeployArguments) => GenerateInitializeDataFunctionReturnType;
