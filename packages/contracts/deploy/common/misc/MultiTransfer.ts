import { ethers } from 'hardhat';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { red } from 'ansi-colors';

const CONTRACT_NAME = 'MultiTransfer' as const;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

type DeployArguments = undefined;

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async () => {
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction();
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployMultiTransfer = createNonProxyContractDeployFunction(_generateDeployTransaction);

// when execute with `npx hardhat run deploy/common/misc/MultiTransfer.ts`
if (typeof require !== 'undefined' && require.main === module) {
  (async () => {
    await deployMultiTransfer(undefined);
  })().catch((error) => {
    console.error(red(`Error in deployMultiTransfer: ${error.message}`));
    process.exit(1);
  });
}
