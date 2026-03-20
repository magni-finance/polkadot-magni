import hre, { ethers } from 'hardhat';

import { Addressable, parseUnits } from 'ethers';

import LIAR_FINANCE_MAINNET_ADDRESSES from '@data/kaia-mainnet/lair-finance.json';
import ORAKL_MAINNET_ADDRESSES from '@data/kaia-mainnet/orakl.json';
import LIAR_FINANCE_TESTNET_ADDRESSES from '@data/kaia-testnet/lair-finance.json';
import ORAKL_TESTNET_ADDRESSES from '@data/kaia-testnet/orakl.json';
import { GenereateDeployTransactionFunctionType, createNonProxyContractDeployFunction, getLibraryReferences } from '@deploy/utils';

const CONTRACT_NAME = 'OraklPriceOracle__stKAIA' as const;

type DeployArguments =
  | undefined
  | {
      stKAIA?: string | Addressable;
    };

const createFactory = async () => {
  const factory = await ethers.getContractFactory(CONTRACT_NAME, {
    libraries: await getLibraryReferences(CONTRACT_NAME),
  });
  return factory;
};

const _generateDeployTransaction: GenereateDeployTransactionFunctionType<DeployArguments> = async (params) => {
  const [oraklAddresses, liarFinanceAddresses] =
    hre.network.name === 'kaia-mainnet' || process.env.HARDHAT_FORK_NETWORK_NAME === 'kaia-mainnet'
      ? [ORAKL_MAINNET_ADDRESSES, LIAR_FINANCE_MAINNET_ADDRESSES]
      : hre.network.name === 'kaia-testnet' || process.env.HARDHAT_FORK_NETWORK_NAME === 'kaia-testnet'
        ? [ORAKL_TESTNET_ADDRESSES, LIAR_FINANCE_TESTNET_ADDRESSES]
        : [];

  if (!oraklAddresses || !liarFinanceAddresses) {
    throw new Error(`Unsupported network: ${hre.network.name}`);
  }

  const stKAIAAddress = params?.stKAIA
    ? // use provided stKAIA address if given
      typeof params.stKAIA === 'string'
      ? params.stKAIA
      : await params.stKAIA.getAddress()
    : // fallback to known address from data file
      liarFinanceAddresses.stKAIA;

  const factory = await createFactory();
  const deployTransaction = await factory.getDeployTransaction({
    name: 'mBTC/stKAIA',
    symbol: 'mBTC/stKAIA',

    mTokenFeed: oraklAddresses['BTC-USDT'].proxy,
    feed1: oraklAddresses['KAIA-USDT'].proxy,
    feed2: stKAIAAddress,

    PRECISION: parseUnits('1', 28), // final precision
    PRECISION__mTokenFeed: parseUnits('1', 8), // BTC/USDT
    PRECISION__feed1: parseUnits('1', 8), // KAIA/USDT
    PRECISION__feed2: parseUnits('1', 18), // stKAIA/KAIA

    dir1: 1, // DIV
    dir2: 1, // DIV
  });
  return { contractName: CONTRACT_NAME, deployTransaction, factory };
};

export const deployOraklPriceOracle__stKAIA = createNonProxyContractDeployFunction(_generateDeployTransaction);
