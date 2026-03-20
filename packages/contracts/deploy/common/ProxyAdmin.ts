import { ethers } from 'hardhat';

import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { red } from 'ansi-colors';

const CONTRACT_NAME = 'ProxyAdmin' as const;

type DeployArguments = undefined;

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async () => {
  const deployer = await getNamedSigner('deployer');
  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction(deployer);
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

// DToken should be deployed as multi-collateral token
export const deployProxyAdmin = createNonProxyContractDeployFunction(_generateDeployTransaction);

if (typeof require !== 'undefined' && require.main === module) {
  console.error(red(`Cannot replace ProxyAdmin contract`));
  process.exit(1);
}
