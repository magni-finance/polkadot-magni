import { ethers } from 'hardhat';

import { Addressable, ZeroAddress } from 'ethers';

import { ContractDeployFunctionOpts, GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getContractAddress, getNamedSigner, waitAndLogAccumulatedGasUsed } from '@lib';

const ARTIFACT_NAME = 'STCore' as const;
const CONTRACT_NAME = 'MockstCORE' as const;

type DeployArguments = undefined;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(ARTIFACT_NAME, {
    libraries: await getLibraryReferences(ARTIFACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export async function STCore__setEarnAddress(earn?: string | Addressable, opts?: ContractDeployFunctionOpts) {
  const c = await ethers.getContractAt(ARTIFACT_NAME, getContractAddress(CONTRACT_NAME));
  const signer = opts?.signer ?? (await getNamedSigner('deployer'));
  if ((await c.earn()) === ZeroAddress) {
    const tx = await c.connect(signer).setEarnAddress(
      earn ?? getContractAddress('MockEarn'), //earn
    );
    await waitAndLogAccumulatedGasUsed(tx, 'STCore.setEarnAddress');
  }
}

export const deployMockSTCore = createNonProxyContractDeployFunction(_generateDeployTransaction);
