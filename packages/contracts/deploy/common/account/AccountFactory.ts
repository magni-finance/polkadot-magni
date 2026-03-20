import hre, { ethers } from 'hardhat';

import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createUUPSProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { getContractAddress } from '@lib/address-book';

const CONTRACT_NAME = 'AccountFactory' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments =
  | undefined
  | {
      account?: string;
      registry?: string;
    };

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async () => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

const _generateInitializeData: GenerateInitializeDataFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();
  return factory.interface.encodeFunctionData('initialize', [
    params?.account ?? getContractAddress('Account'), // _account
    params?.registry ?? getContractAddress('Registry'), // _registry
  ]);
};

export const deployAccountFactory = createUUPSProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData, { skipInitialize: true });

// when execute with `npx hardhat run deploy/common/account/AccountFactory.ts`
if (typeof require !== 'undefined' && require.main === module) {
  // simple upgrade
  deployAccountFactory
    .upgrade(undefined, { upgrade: true })
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
