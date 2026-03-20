import hre, { ethers } from 'hardhat';

import { Addressable, parseUnits } from 'ethers';

import ORAKL_MAINNET_ADDRESSES from '@data/kaia-mainnet/orakl.json';
import SWAPSCANNER_MAINNET_ADDRESSES from '@data/kaia-mainnet/swapscanner.json';
import ORAKL_TESTNET_ADDRESSES from '@data/kaia-testnet/orakl.json';
import SWAPSCANNER_TESTNET_ADDRESSES from '@data/kaia-testnet/swapscanner.json';
import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'OraklPriceOracle__wgcKAIA' as const;

type DeployArguments =
  | undefined
  | {
      wgcKAIA?: string | Addressable;
    };

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const [oraklAddresses, swapscannerAddresses] =
    hre.network.name === 'kaia-mainnet' || process.env.HARDHAT_FORK_NETWORK_NAME === 'kaia-mainnet'
      ? [ORAKL_MAINNET_ADDRESSES, SWAPSCANNER_MAINNET_ADDRESSES]
      : hre.network.name === 'kaia-testnet' || process.env.HARDHAT_FORK_NETWORK_NAME === 'kaia-testnet'
        ? [ORAKL_TESTNET_ADDRESSES, SWAPSCANNER_TESTNET_ADDRESSES]
        : [];

  if (!oraklAddresses || !swapscannerAddresses) {
    throw new Error(`Unsupported network: ${hre.network.name}`);
  }

  const wgcKAIAAddress = params?.wgcKAIA
    ? // use provided wgcKAIA address if given
      typeof params.wgcKAIA === 'string'
      ? params.wgcKAIA
      : await params.wgcKAIA.getAddress()
    : // fallback to known address from data file
      swapscannerAddresses.wgcKAIA;

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction({
    name: 'mBTC/wgcKAIA',
    symbol: 'mBTC/wgcKAIA',

    mTokenFeed: oraklAddresses['BTC-USDT'].proxy,
    feed1: oraklAddresses['KAIA-USDT'].proxy,
    feed2: wgcKAIAAddress,

    PRECISION: parseUnits('1', 28), // final precision
    PRECISION__mTokenFeed: parseUnits('1', 8), // BTC/USDT
    PRECISION__feed1: parseUnits('1', 8), // KAIA/USDT
    PRECISION__feed2: parseUnits('1', 18), // wgcKAIA/KAIA

    dir1: 1, // DIV
    dir2: 1, // DIV
  });
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployOraklPriceOracle__wgcKAIA = createNonProxyContractDeployFunction(_generateDeployTransaction);
