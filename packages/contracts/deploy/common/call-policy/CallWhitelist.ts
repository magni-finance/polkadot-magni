import hre, { ethers } from 'hardhat';

import { Addressable } from 'ethers';

import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createUUPSProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { waitAndLogAccumulatedGasUsed } from '@lib';
import { getContractAddress, getNamedSigner } from '@lib/address-book';

const CONTRACT_NAME = 'CallWhitelist' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments =
  | undefined
  | {
      registry?: string | Addressable;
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
    params?.registry ?? getContractAddress('Registry'), // _registry
    deployer.address, // _owner
  ]);
};

export const deployCallWhitelist = createUUPSProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData, { skipInitialize: true });

export async function CallWhitelist__setWhitelisted(target: string | Addressable, selector: string, value: bigint) {
  const contract = await ethers.getContractAt(CONTRACT_NAME, getContractAddress(CONTRACT_NAME));
  const tx = await contract.setWhitelisted(target, selector, value);
  await waitAndLogAccumulatedGasUsed(tx, `${CONTRACT_NAME}.setWhitelisted(${target}, ${selector}, ${value})`);
}

export async function CallWhitelist__setWhitelistedArray(target: string | Addressable, selectors: string[], value: bigint) {
  const targetAddress = typeof target === 'string' ? target : await target.getAddress();
  const contract = await ethers.getContractAt(CONTRACT_NAME, getContractAddress(CONTRACT_NAME));

  const selectorsToSet: string[] = [];
  for (const selector of selectors) {
    const oldValue = await contract.isAllowed(target, selector);
    if (oldValue.allowed !== value) selectorsToSet.push(selector);
  }

  if (selectorsToSet.length === 0) {
    console.log(`No selectors to update for ${targetAddress}, skipping CallWhitelist.setWhitelistedArray`);
    return;
  }

  const tx = await contract.setWhitelistedArray(target, selectors, value);
  await waitAndLogAccumulatedGasUsed(tx, `${CONTRACT_NAME}.setWhitelistedArray(${target}, ${selectors.join(',')}, ${value})`);
}

// when execute with `npx hardhat run deploy/common/facets/DVXBorrowingFees.ts`
if (typeof require !== 'undefined' && require.main === module) {
  // simple upgrade
  deployCallWhitelist
    .upgrade(undefined, { upgrade: true })
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
