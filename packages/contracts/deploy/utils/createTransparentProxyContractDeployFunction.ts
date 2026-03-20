import { ethers } from 'hardhat';

import { BaseContract } from 'ethers';

import { getContractAddress, getContractAddressOrUndefinedIfExists, getNamedSigner } from '@lib/address-book';
import { waitAndLogAccumulatedGasUsed } from '@lib/waitAndLogAccumulatedGasUsed';
import { ERC1967Proxy } from '@typechain-types';

import { createNonProxyContractDeployFunction } from './createNonProxyContractDeployFunction';
import { GenerateInitializeDataFunctionType, GenereateDeployTransactionFunctionType, ProxyContractDeployFunctionOpts } from './types';

/**
 * @dev Create a Transparent Proxy contract deploy function
 * @param contractName DVX contract name
 * @returns UUPS Proxy contract deploy function with processing opts

 */
export function createTransparentProxyContractDeployFunction<T extends BaseContract, DeployArguments>(
  generateLogicDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments>,
  generateInitializeData: GenerateInitializeDataFunctionType<DeployArguments>,
  createOpts?: { skipInitialize?: boolean; useCommonName?: boolean },
) {
  const _createSetup = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
    const signer = opts?.signer ?? (await getNamedSigner('deployer'));
    const proxyFactory = await ethers.getContractFactory('TransparentUpgradeableProxy', signer);

    const {
      contractName,
      commonName,
      deployTransaction: logicDeployTransaction,
      factory: logicFactory,
    } = typeof generateLogicDeployTransaction === 'function' ? await generateLogicDeployTransaction(args) : generateLogicDeployTransaction;

    if (createOpts?.useCommonName && !commonName) {
      throw new Error(`commonName is required when useCommonName is set to true`);
    }

    const logicContractName = (createOpts?.useCommonName ? commonName : contractName) + '__Implementation';
    const proxyContractName = contractName + '__Proxy';

    const logicOldAddressOrUndefined = await getContractAddressOrUndefinedIfExists(logicContractName);
    const proxyOldAddressOrUndefined = await getContractAddressOrUndefinedIfExists(proxyContractName);

    const logicGenerateFunction = async () => {
      return { contractName: logicContractName, deployTransaction: logicDeployTransaction, factory: logicFactory };
    };

    return {
      signer,
      proxyFactory,
      contractName,
      logicDeployTransaction,
      logicFactory,
      logicContractName,
      proxyContractName,
      logicOldAddressOrUndefined,
      proxyOldAddressOrUndefined,
      logicGenerateFunction,
    };
  };

  const _deployImpl = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
    const setup = await _createSetup(args, opts);
    const logicDeployFunction = createNonProxyContractDeployFunction({
      contractName: setup.logicContractName,
      deployTransaction: setup.logicDeployTransaction,
      factory: setup.logicFactory,
    });
    const logic: T = (await logicDeployFunction(args, { ...opts, signer: setup.signer })) as unknown as T;
    return { logic };
  };

  const deployImplAndProxyWithInit = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
    if (createOpts?.skipInitialize) throw new Error(`deployImplAndProxyWithInit: skipInitialize is set to true, but trying to deploy with init`);
    const { logic } = await _deployImpl(args, opts);

    const setup = await _createSetup(args, opts);

    const proxyDeployFunction = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
      const initData = await generateInitializeData(args);
      if (Array.isArray(initData)) throw new Error('Array type initialize data is not supported');
      const deployTransaction = await setup.proxyFactory.getDeployTransaction(logic, getContractAddress('ProxyAdmin'), initData);
      return { contractName: setup.proxyContractName, deployTransaction, factory: setup.proxyFactory };
    };

    const proxy = await createNonProxyContractDeployFunction(proxyDeployFunction)(args, opts);
    const contract = setup.logicFactory.attach(proxy).connect(setup.signer) as unknown as T;

    return { proxy: proxy as ERC1967Proxy, contract, logic };
  };

  const deployImplAndProxyWithoutInit = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
    if (!createOpts?.skipInitialize) throw new Error(`deployImplAndProxyWithoutInit: skipInitialize is set to false, but trying to deploy without init`);
    const { logic } = await _deployImpl(args, opts);

    const setup = await _createSetup(args, opts);

    const proxyDeployFunction = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
      const deployTransaction = await setup.proxyFactory.getDeployTransaction(logic, getContractAddress('ProxyAdmin'), '0x');
      return { contractName: setup.proxyContractName, deployTransaction, factory: setup.proxyFactory };
    };

    const proxy = await createNonProxyContractDeployFunction(proxyDeployFunction)(args, opts);
    const contract = setup.logicFactory.attach(proxy).connect(setup.signer) as unknown as T;

    return { proxy: proxy as ERC1967Proxy, contract, logic };
  };

  const initProxy = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
    if (!createOpts?.skipInitialize)
      throw new Error(`initProxy: skipInitialize is set to false, but trying to init proxy. proxy must be init before when deployed.`);

    const setup = await _createSetup(args, opts);
    if (!setup.logicOldAddressOrUndefined) throw new Error(`initProxy: logic is not deployed yet`);
    if (!setup.proxyOldAddressOrUndefined) throw new Error(`initProxy: proxy is not deployed yet`);

    const logic = setup.logicFactory.attach(setup.logicOldAddressOrUndefined).connect(setup.signer) as unknown as T;
    const proxy = setup.proxyFactory.attach(setup.proxyOldAddressOrUndefined).connect(setup.signer) as unknown as ERC1967Proxy;
    const contract = setup.logicFactory.attach(proxy).connect(setup.signer) as unknown as T;

    const initData = await generateInitializeData(args);
    if (Array.isArray(initData)) throw new Error('Array type initialize data is not supported');

    const transaction = await setup.signer.sendTransaction({ to: proxy, data: initData });
    await waitAndLogAccumulatedGasUsed(transaction, { caption: `initialized ${setup.contractName} at ${setup.proxyOldAddressOrUndefined}` });

    return { proxy, contract, logic };
  };

  const upgrade = async (args: DeployArguments, opts?: ProxyContractDeployFunctionOpts) => {
    const setup = await _createSetup(args, opts);
    if (!setup.logicOldAddressOrUndefined) throw new Error(`initProxy: logic is not deployed yet`);
    if (!setup.proxyOldAddressOrUndefined) throw new Error(`initProxy: proxy is not deployed yet`);

    const proxyAdmin = await ethers.getContractAt('ProxyAdmin', getContractAddress('ProxyAdmin'));

    const logicDeployFunction = createNonProxyContractDeployFunction({
      contractName: setup.logicContractName,
      deployTransaction: setup.logicDeployTransaction,
      factory: setup.logicFactory,
    });
    const logic: T = (await logicDeployFunction(args, {
      ...opts,
      signer: setup.signer,
      force: true,
    })) as unknown as T;
    const proxy = setup.proxyFactory.attach(setup.proxyOldAddressOrUndefined).connect(setup.signer) as unknown as ERC1967Proxy;

    const upgradeTx = opts?.upgradeToAndCallData
      ? await proxyAdmin.upgradeAndCall(proxy, logic, opts.upgradeToAndCallData)
      : await proxyAdmin.upgradeAndCall(proxy, logic, '0x');
    await waitAndLogAccumulatedGasUsed(upgradeTx, {
      caption: `upgraded ${setup.contractName} (proxy: ${setup.proxyOldAddressOrUndefined}, old impl: ${setup.logicOldAddressOrUndefined}, new impi: ${await logic.getAddress()})`,
    });

    const contract = setup.logicFactory.attach(proxy).connect(setup.signer) as unknown as T;

    return { proxy, contract, logic };
  };

  return {
    deployImplAndProxyWithInit,
    deployImplAndProxyWithoutInit,
    initProxy,
    upgrade,
  };
}
