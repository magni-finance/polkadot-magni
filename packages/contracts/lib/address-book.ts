import hre, { ethers } from 'hardhat';

import { Block, Transaction, TransactionResponse, ZeroAddress, getAddress, isAddress, keccak256 } from 'ethers';

import { NetworkData } from '@IHB1-Foundation/magni-common';
import { getConfig } from '@data';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';
import { execSync } from 'child_process';
import fs from 'fs';
import { get, has, set } from 'lodash';
import path from 'path';

import { CHAINLINK_ADDRESS_FILE, CONTRACT_ADDRESS_FILE, CONTRACT_ADDRESS_HISTORY_FILE, EOA_ADDRESS_FILE, TOKEN_ADDRESS_FILE, getNetworkDir } from './dirs';

const isHardhat =
  hre.network.name === 'anvil' ||
  hre.network.name === 'hardhat' ||
  hre.network.name === 'localhost' ||
  (hre.network.config as any)?.url === 'http://127.0.0.1:8545';

export const BLOCK_CONFIRMATION = isHardhat ? 0 : hre.network.name === 'kaia-testnet' ? 2 : 1;

let _CONTRACT_ADDRESS_CACHE: undefined | { [contractName: string]: { address: string; blockNumber: number } };

function _loadCacheIfPossible() {
  if (!_CONTRACT_ADDRESS_CACHE) {
    if (fs.existsSync(CONTRACT_ADDRESS_FILE)) {
      _CONTRACT_ADDRESS_CACHE = JSON.parse(fs.readFileSync(CONTRACT_ADDRESS_FILE, 'utf-8'));
    } else {
      _CONTRACT_ADDRESS_CACHE = {};
      fs.writeFileSync(CONTRACT_ADDRESS_FILE, '{}', 'utf-8');
    }
  }
}

interface HistoryDataType {
  [contractName: string]: {
    address: string;
    blockNumber: number;
    txHash: string;
    commitHash: string;
    initCodeHash: string;
  }[];
}

export function getContractAddress(_path: string) {
  _loadCacheIfPossible();

  const address = get(_CONTRACT_ADDRESS_CACHE, `${_path}.address`);
  if (!address) {
    console.error(Object.keys(_CONTRACT_ADDRESS_CACHE!));
    throw new Error(`Cannot find address for path: ${_path}`);
  }
  if (!isAddress(address)) throw new Error(`Invalid address: ${address} (path: ${_path})`);

  return getAddress(address);
}
export function getContractNames(filterProxySuffix = false): string[] {
  _loadCacheIfPossible();

  const names = Object.keys(_CONTRACT_ADDRESS_CACHE!);
  if (filterProxySuffix) {
    return names.filter((name) => !name.includes('__Proxy') && !name.includes('__Implementation'));
  }
  return names;
}

export function getContractAddressOrUndefined(_path: string) {
  _loadCacheIfPossible();

  if (has(_CONTRACT_ADDRESS_CACHE, _path)) {
    return getContractAddress(_path);
  }
  return undefined;
}

// read `data/<NETWORK_NAME>/<VENDOR_NAME>.json`
export function getVendorValue(vendorName: string, _path: string) {
  const vendorFile = path.join(getNetworkDir(hre.network.name), `${vendorName}.json`);
  if (!fs.existsSync(vendorFile)) {
    throw new Error(`Cannot find vendor file: ${vendorFile} (network: ${hre.network.name})`);
  }

  const vendorData = JSON.parse(fs.readFileSync(vendorFile, 'utf-8'));
  if (!has(vendorData, _path)) {
    throw new Error(`Cannot find vendor data for path: ${_path} (vendor file: ${vendorFile})`);
  }

  return get(vendorData, _path);
}

const hardhatBlockNumber = 1;
export function setContractAddress(
  _path: string,
  address: string,
  block: Block,
  transaction: Transaction | TransactionResponse | { hash: string; data: string },
) {
  _loadCacheIfPossible();

  if (!isAddress(address)) throw new Error(`Invalid address: ${address}`);
  address = getAddress(address);

  const blockNumber = isHardhat ? hardhatBlockNumber : block.number;
  const txHash = isHardhat ? ZeroAddress : transaction.hash!;

  set(_CONTRACT_ADDRESS_CACHE!, _path, { address, blockNumber: blockNumber });

  fs.writeFileSync(CONTRACT_ADDRESS_FILE, JSON.stringify(_CONTRACT_ADDRESS_CACHE, null, 2) + '\n');

  // write contract history
  const history: HistoryDataType = fs.existsSync(CONTRACT_ADDRESS_HISTORY_FILE) ? JSON.parse(fs.readFileSync(CONTRACT_ADDRESS_HISTORY_FILE, 'utf-8')) : {};
  history[_path] ??= [];
  if (!history[_path].some((v: any) => v.address === address)) {
    history[_path].push({
      address,
      blockNumber,
      txHash,
      initCodeHash: keccak256(transaction.data),
      commitHash: isHardhat ? 'N/A' : execSync('git rev-parse HEAD').toString().trim(),
    });
    fs.writeFileSync(CONTRACT_ADDRESS_HISTORY_FILE, JSON.stringify(history, null, 2) + '\n');
  }
}

export async function existsContractWithSameInitCodeHash(_path: string, initCodeHash: string): Promise<boolean> {
  const addressOrUndefined = getContractAddressOrUndefined(_path);
  if (addressOrUndefined === undefined) return false;

  if (!fs.existsSync(CONTRACT_ADDRESS_HISTORY_FILE)) return false;
  const history: HistoryDataType = JSON.parse(fs.readFileSync(CONTRACT_ADDRESS_HISTORY_FILE, 'utf-8'));
  history[_path] ??= [];
  const contracts = history[_path].filter((v: any) => v.initCodeHash === initCodeHash);

  const allExists = await Promise.all(contracts.map(({ address }) => ethers.provider.getCode(address).then((code) => code !== '0x')));
  const exist = allExists.some((v) => v);

  return exist;
}

let _TOKEN_ADDRESS_CACHE: Record<string, string> | undefined;
export function getTokenAddress(symbol: string) {
  if (!_TOKEN_ADDRESS_CACHE) {
    _TOKEN_ADDRESS_CACHE = JSON.parse(fs.readFileSync(TOKEN_ADDRESS_FILE, 'utf-8'));
  }
  const v = get(_TOKEN_ADDRESS_CACHE, symbol);

  if (!v) throw new Error(`Cannot find address for symbol: ${symbol}`);
  if (!isAddress(v)) throw new Error(`Invalid address: ${v} (symbol: ${symbol})`);
  return getAddress(v);
}

export function getTokenSymbols() {
  if (!_TOKEN_ADDRESS_CACHE) {
    _TOKEN_ADDRESS_CACHE = JSON.parse(fs.readFileSync(TOKEN_ADDRESS_FILE, 'utf-8'));
  }
  return Object.keys(_TOKEN_ADDRESS_CACHE!);
}

let _EOA_ADDRESS_CACHE: Record<string, string> | undefined;
export function getEOAAddress(_path: string) {
  if (!_EOA_ADDRESS_CACHE) {
    _EOA_ADDRESS_CACHE = JSON.parse(fs.readFileSync(EOA_ADDRESS_FILE, 'utf-8'));
  }
  const v = get(_EOA_ADDRESS_CACHE, _path);

  if (!v) throw new Error(`Cannot find address for name: ${_path}`);
  if (!isAddress(v)) throw new Error(`Invalid address: ${v} (symbol: ${_path})`);
  return getAddress(v);
}

export function getEOANames() {
  if (!_EOA_ADDRESS_CACHE) {
    _EOA_ADDRESS_CACHE = JSON.parse(fs.readFileSync(EOA_ADDRESS_FILE, 'utf-8'));
  }
  return Object.keys(_EOA_ADDRESS_CACHE!);
}

let _CHAINLINK_ADDRESS_CACHE: Record<string, string> | undefined;
export function getChainlinkAddress(_path: string) {
  if (!_CHAINLINK_ADDRESS_CACHE) {
    if (!fs.existsSync(CHAINLINK_ADDRESS_FILE)) {
      throw new Error(`Cannot find chainlink address file: ${CHAINLINK_ADDRESS_FILE}`);
    }
    _CHAINLINK_ADDRESS_CACHE = JSON.parse(fs.readFileSync(CHAINLINK_ADDRESS_FILE, 'utf-8'));
  }
  const v = get(_CHAINLINK_ADDRESS_CACHE, _path);

  if (!v) throw new Error(`Cannot find address for name: ${_path}`);
  if (!isAddress(v)) throw new Error(`Invalid address: ${v} (name: ${_path})`);
  return getAddress(v);
}

export function getPrefixedAddress(v: string) {
  const [prefix, name] = (v as string).split(':');

  if (isAddress(v)) return getAddress(v);

  switch (prefix) {
    case 'contract':
      return getContractAddress(name);
    case 'token':
      return getTokenAddress(name);
    case 'eoa':
    case 'EOA':
      return getEOAAddress(name);
    case 'chainlink':
      return getChainlinkAddress(name);

    default:
      throw new Error(`Invalid prefix: ${prefix}`);
  }
}

export async function isContractExists(address: string): Promise<boolean> {
  return ethers.provider.getCode(address).then((code) => code !== '0x');
}

export async function getContractAddressOrUndefinedIfExists(contractName: string): Promise<string | undefined> {
  const contractNameOrUndefined = getContractAddressOrUndefined(contractName);
  if (!contractNameOrUndefined) return undefined;
  if (await isContractExists(contractNameOrUndefined)) return contractNameOrUndefined;
  return undefined;
}

/**
 * @dev get contract deploy history (order by blockNumber desc)
 */
export function getContractHistory(contractName: string) {
  const allHistory: HistoryDataType = JSON.parse(fs.readFileSync(CONTRACT_ADDRESS_HISTORY_FILE, 'utf-8'));
  const history = allHistory[contractName] ?? [];
  return history;
}

export function deleteContractHistory(contractName: string, contractAddress: string) {
  const allHistory: HistoryDataType = JSON.parse(fs.readFileSync(CONTRACT_ADDRESS_HISTORY_FILE, 'utf-8'));
  const history = allHistory[contractName] ?? [];
  const index = history.findIndex((v) => v.address === contractAddress);

  if (index === -1) {
    console.error(`Cannot find contract history for ${contractName} at ${contractAddress}`);
  }

  history.splice(index, 1);
  allHistory[contractName] = history;
  fs.writeFileSync(CONTRACT_ADDRESS_HISTORY_FILE, JSON.stringify(allHistory, null, 2) + '\n');
}

const _NAMED_SIGNER_CACHE: { [name: string]: SignerWithAddress } = {};
export async function getNamedSigner(name: string) {
  if (!name.startsWith('EOA:') && !name.startsWith('eoa:')) {
    name = 'EOA:' + name;
  }

  if (_NAMED_SIGNER_CACHE[name]) return _NAMED_SIGNER_CACHE[name];

  const address = getPrefixedAddress(name);
  const signer = await ethers.getSigner(address);
  return (_NAMED_SIGNER_CACHE[name] = signer);
}

export const MitosisAddress = {};
