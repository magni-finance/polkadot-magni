import { ethers } from 'hardhat';

import { Addressable, ZeroAddress, isAddress } from 'ethers';

import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createUUPSProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { waitAndLogAccumulatedGasUsed } from '@lib';
import { getContractAddress, getNamedSigner } from '@lib/address-book';
import { yellow } from 'ansi-colors';

const CONTRACT_NAME = 'Registry' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments =
  | undefined
  | {
      accountFactory?: string | Addressable;
      callWhitelist?: string | Addressable;
    };

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async () => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

const _generateInitializeData: GenerateInitializeDataFunctionType<DeployArguments> = async (params) => {
  const deployer = await getNamedSigner('deployer');

  const factory = await createFactory();
  return factory.interface.encodeFunctionData('initialize', [
    deployer.address, // _owner
    params?.accountFactory ?? getContractAddress('AccountFactory'), // _accountFactory
    params?.callWhitelist ?? getContractAddress('CallWhitelist'), // _callPolicy
  ]);
};

export const deployRegistry = createUUPSProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData, { skipInitialize: true });

// eslint-disable-next-line @typescript-eslint/naming-convention
export async function Registry__updateCauldron(cauldron: string | Addressable, value: boolean) {
  const address = typeof cauldron === 'string' ? cauldron : await cauldron.getAddress();

  const contract = await ethers.getContractAt(CONTRACT_NAME, getContractAddress(CONTRACT_NAME));
  const tx = await contract.updateCauldron(address, value);
  await waitAndLogAccumulatedGasUsed(tx, `${CONTRACT_NAME}.updateCauldron(${address}, ${value})`);
}

// when execute with `npx hardhat run deploy/common/facets/DVXBorrowingFees.ts`
if (typeof require !== 'undefined' && require.main === module) {
  // simple upgrade
  deployRegistry
    .upgrade(undefined, { upgrade: true })
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
