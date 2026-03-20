import { ethers } from 'hardhat';

import { Addressable, BigNumberish, ZeroAddress } from 'ethers';

import { ContractDeployFunctionOpts, GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getContractAddress, getNamedSigner, waitAndLogAccumulatedGasUsed } from '@lib';

const CONTRACT_NAME = 'MockEarn' as const;

type DeployArguments = undefined;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export async function MockEarn__initialize(
  params: {
    stCore?: string | Addressable;
    exchangeRate: BigNumberish; // PRECISION=1e6
  },
  opts?: ContractDeployFunctionOpts,
) {
  const c = await ethers.getContractAt(CONTRACT_NAME, getContractAddress(CONTRACT_NAME));
  const signer = opts?.signer ?? (await getNamedSigner('deployer'));
  if ((await c.STCORE()) === ZeroAddress) {
    const tx = await c.connect(signer).initialize(
      params.stCore ?? getContractAddress('MockstCORE'), //stCore
      params.exchangeRate, //exchangeRate
    );
    await waitAndLogAccumulatedGasUsed(tx, 'MockEarn.initialize');
  }
}

export const deployMockEarn = createNonProxyContractDeployFunction(_generateDeployTransaction);
