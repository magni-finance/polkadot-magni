import { BaseContract, keccak256 } from 'ethers';

import { existsContractWithSameInitCodeHash, getContractAddress, getContractAddressOrUndefinedIfExists, getNamedSigner } from '@lib/address-book';
import { waitAndLogAccumulatedGasUsed } from '@lib/waitAndLogAccumulatedGasUsed';
import { gray, yellow } from 'ansi-colors';

import { ContractDeployFunctionOpts, GenereateDeployTransactionFunctionType } from './types';

/**
 * @dev Create a non-proxy contract deploy function
 * @param contractName DVX contract name
 * @param deployTransaction Function to deploy the contract
 * @returns Contract deploy function with processing opts
 */
export function createNonProxyContractDeployFunction<T extends BaseContract, DeployArguments>(
  genereateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments>,
) {
  return async function (args: DeployArguments, opts?: ContractDeployFunctionOpts): Promise<T> {
    const { contractName, deployTransaction, factory } =
      typeof genereateDeployTransaction === 'function' ? await genereateDeployTransaction(args) : genereateDeployTransaction;

    const initCodeHash = keccak256(deployTransaction.data);
    if (await existsContractWithSameInitCodeHash(contractName, initCodeHash)) {
      // throw new Error(`Contract with the same init code hash already exists: ${contractName} (${initCodeHash as string})`);
      const oldAddress = getContractAddress(contractName);
      console.log(yellow(`Reusing ${contractName} at ${oldAddress} with the same init code hash (${initCodeHash as string})`));
      return factory.attach(oldAddress).connect(opts?.signer ?? (await getNamedSigner('deployer'))) as unknown as T;
    }

    const signer = opts?.signer ?? (await getNamedSigner('deployer'));

    const oldAddressOrUndefined = await getContractAddressOrUndefinedIfExists(contractName);

    if (oldAddressOrUndefined) {
      if (opts?.force) {
        console.log(yellow.bold(`Force deploying ${contractName}`));
      } else {
        console.log(gray(`Reusing ${contractName} at ${oldAddressOrUndefined}`));
        const contract = factory.attach(oldAddressOrUndefined).connect(signer) as unknown as T;
        return contract;
      }
    }

    const transaction = await signer.sendTransaction(deployTransaction);
    const receipt = await waitAndLogAccumulatedGasUsed(transaction, { contractName, write: true });
    const contract = factory.attach(receipt.contractAddress!).connect(signer) as unknown as T;

    return contract;
  };
}
