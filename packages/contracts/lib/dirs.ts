import hre from 'hardhat';

import { networkNameToDirName } from '@IHB1-Foundation/magni-common';
import path from 'path';

export const ARTIFACTS_DIR = path.join(__dirname, '../artifacts');

export const DATA_DIR = path.join(__dirname, '../data');

export const getNetworkDir = (networkName: string) => {
  if (process.env.HARDHAT_USE_FORK_DATA_DIR === 'true') {
    if (!process.env.HARDHAT_FORK_NETWORK_NAME) {
      throw new Error('HARDHAT_FORK_NETWORK_NAME is not set');
    }
    return path.join(DATA_DIR, networkNameToDirName(process.env.HARDHAT_FORK_NETWORK_NAME));
  }

  const suffix = process.env.HARDHAT_FORK_NETWORK_NAME ? `-${process.env.HARDHAT_FORK_NETWORK_NAME}` : '';
  return path.join(DATA_DIR, networkNameToDirName(networkName) + suffix);
};

export const NETWOKR_DIR = getNetworkDir(hre.network.name === 'localhost' ? 'hardhat' : hre.network.name);
console.log('NETWOKR_DIR', NETWOKR_DIR);

export const TOKEN_ADDRESS_FILE = path.join(NETWOKR_DIR, 'token.json');
export const CONTRACT_ADDRESS_FILE = path.join(NETWOKR_DIR, 'contract.json');
export const CONTRACT_ADDRESS_HISTORY_FILE = path.join(NETWOKR_DIR, 'contract-history.json');
export const EOA_ADDRESS_FILE = path.join(NETWOKR_DIR, 'EOA.json');
export const CHAINLINK_ADDRESS_FILE = path.join(NETWOKR_DIR, 'chainlink.json');
