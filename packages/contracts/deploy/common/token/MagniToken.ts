import hre, { ethers } from 'hardhat';

import { Addressable, BigNumberish, isAddress } from 'ethers';

import { getConfig } from '@data';
import {
  GenerateInitializeDataFunctionType,
  GenereateDeployTransactionFunctionType,
  createUUPSProxyContractDeployFunction,
  getLibraryReferences,
} from '@deploy/utils';
import { waitAndLogAccumulatedGasUsed } from '@lib';
import { getContractAddress } from '@lib/address-book';

const config = getConfig(hre);

const CONTRACT_NAME = 'MagniToken' as const;
const ARTIFACT_NAME = config.isTestnet ? ('MockMagniToken' as const) : ('MagniToken' as const);

const createFactory = async () => {
  const factory = await ethers.getContractFactory(ARTIFACT_NAME, {
    libraries: await getLibraryReferences(ARTIFACT_NAME),
  });
  return factory;
};

type DeployArguments = {
  registry?: string | Addressable;
  name: string;
  symbol: string;
  decimals: BigNumberish;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: `${CONTRACT_NAME}__${params.symbol}`, deployTransaction, factory };
};

const _generateInitializeData: GenerateInitializeDataFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();

  let registryAddress = params.registry ?? getContractAddress('Registry');
  registryAddress = typeof registryAddress === 'string' ? registryAddress : await registryAddress.getAddress();
  registryAddress = isAddress(registryAddress) ? registryAddress : getContractAddress(registryAddress);

  return factory.interface.encodeFunctionData('initialize', [
    registryAddress, // _registry
    params.name, // name
    params.symbol, // symbol
    params.decimals, // decimals
  ]);
};

export const deployMagniToken = createUUPSProxyContractDeployFunction(_generateDeployTransaction, _generateInitializeData);

export async function MagniToken__mintInitialBalance(mToken: string | Addressable, to: string | Addressable, amount: BigNumberish) {
  if (!config.isTestnet) {
    throw new Error('MagniToken__mintInitialBalance can only be executed on testnet');
  }

  let mTokenAddress = typeof mToken === 'string' ? mToken : await mToken.getAddress();
  mTokenAddress = isAddress(mTokenAddress) ? mTokenAddress : getContractAddress(mTokenAddress);

  const MagniToken = await ethers.getContractAt(ARTIFACT_NAME, mTokenAddress);

  const toAddress = typeof to === 'string' ? to : await to.getAddress();

  const balance = await MagniToken.balanceOf(toAddress);
  if (balance > amount) {
    console.log(`MagniToken: address ${toAddress} already has balance ${ethers.formatUnits(balance, await MagniToken.decimals())}, skip mint`);
    return;
  }

  const tx = await MagniToken.mintInitialBalance(toAddress, amount);
  console.log(`MagniToken: mint ${ethers.formatUnits(amount, await MagniToken.decimals())} to ${toAddress}, tx: ${tx.hash}`);
  await waitAndLogAccumulatedGasUsed(tx, { caption: `MagniToken: mintInitialBalance to ${toAddress}` });
}

// when execute with `npx hardhat run deploy/common/token/MagniToken.ts`
if (typeof require !== 'undefined' && require.main === module) {
  // // simple upgrade
  // deployMagniToken
  //   .upgrade(undefined, { upgrade: true })
  //   .then(() => process.exit(0))
  //   .catch((error) => {
  //     console.error(error);
  //     process.exit(1);
  //   });
}
