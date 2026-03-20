import 'hardhat-contract-sizer';
import 'hardhat-tracer';
import { HardhatUserConfig, extendEnvironment } from 'hardhat/config';
import { HardhatRuntimeEnvironment, HttpNetworkUserConfig, NetworkUserConfig } from 'hardhat/types';

import { Mnemonic, ethers } from 'ethers';

import { NetworkData } from '@IHB1-Foundation/magni-common';
import '@nomicfoundation/hardhat-toolbox';
import { yellow } from 'ansi-colors';
import 'dotenv/config';
import 'tsconfig-paths/register';

import './tasks';

const AUTO_MINE_ENABLED = process.env.HARDHAT_AUTO_MINE === 'true';
const DEFAULT_MNEMONIC = 'test test test test test test test test test test test junk';

const FORK_NETWORK_NAME = process.env.HARDHAT_FORK_NETWORK_NAME;
const FORKING_NETWORK_DATA = FORK_NETWORK_NAME !== undefined ? NetworkData[FORK_NETWORK_NAME as keyof typeof NetworkData] : undefined;
if (FORK_NETWORK_NAME !== undefined && FORKING_NETWORK_DATA === undefined) {
  console.error(`Invalid network name for forking: ${FORK_NETWORK_NAME}`);
  process.exit(1);
}
const FORKING_RPC_URL_ENV_VAR_NAME = process.env.HARDHAT_FORKING_RPC_URL_ENV_VAR_NAME ?? 'HARDHAT_FORKING_RPC_URL';

const LOCALHOST_URL = process.env.HARDHAT_LOCALHOST_URL ?? 'http://127.0.0.1:8545';
const LOCALHOST_DONT_USE_JSONRPC_PROVIDER = process.env.HARDHAT_LOCALHOST_DONT_USE_JSONRPC_PROVIDER === 'true';

const DEFAULT_SOLC_CONFIG = {
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
    evmVersion: 'paris',
    outputSelection: {
      '*': {
        '*': ['storageLayout', 'evm.bytecode', 'evm.deployedBytecode', 'abi', 'evm.methodIdentifiers', 'metadata'],
        '': ['ast'],
      },
    },
  },
};
const SOLC_0_8_23 = {
  version: '0.8.23',
  ...DEFAULT_SOLC_CONFIG,
};
const SOLC_0_8_24 = {
  version: '0.8.24',
  ...DEFAULT_SOLC_CONFIG,
};
const SOLC_0_8_18 = {
  version: '0.8.18',
  ...DEFAULT_SOLC_CONFIG,
};

const config: HardhatUserConfig = {
  solidity: {
    compilers: [SOLC_0_8_24, SOLC_0_8_23, SOLC_0_8_18],
    overrides: {
      'contracts/lib/swapscanner/GCKLAYV2.sol': SOLC_0_8_18,
      'contracts/lib/swapscanner/WGCKLAY.sol': SOLC_0_8_24,
    },
  },

  networks: {
    hardhat: {
      chainId: FORKING_NETWORK_DATA?.chainId ?? NetworkData.hardhat.chainId,
      forking: FORKING_NETWORK_DATA !== undefined ? { url: process.env[FORKING_RPC_URL_ENV_VAR_NAME] ?? FORKING_NETWORK_DATA?.defaultRpcUrl } : undefined,

      allowUnlimitedContractSize: false,
      accounts: {
        mnemonic: DEFAULT_MNEMONIC,
        count: 40,
        accountsBalance: '10000000000000000000000000000', // 10 billion ETH
      },
      // loggingEnabled: process.env.NODE_ENV === 'test' ? false : true,
      loggingEnabled: false,

      ...(AUTO_MINE_ENABLED && {
        mining: {
          auto: true,
          interval: 1000,
          mempool: {
            order: 'fifo',
          },
        },
      }),

      gasPrice: FORKING_NETWORK_DATA?.chainId === 8217 || FORKING_NETWORK_DATA?.chainId === 1001 ? 50e9 : 1e9, // Use higher gas price for Kaia (mainnet and testnet)

      chains: {
        [NetworkData.hardhat.chainId]: {
          hardforkHistory: {
            constantinople: 1,
            petersburg: 1,
            istanbul: 1,
            muirGlacier: 1,
            berlin: 1,
            london: 1,
            arrowGlacier: 1,
            grayGlacier: 1,
            merge: 1,
            shanghai: 1,
            cancun: 1,
            prague: 1,
          },
        },
        ...(FORKING_NETWORK_DATA && {
          // for kaia mainnet
          [FORKING_NETWORK_DATA.chainId]: {
            hardforkHistory: {
              constantinople: 1,
              petersburg: 1,
              istanbul: 1,
              muirGlacier: 1,
              berlin: 1,
              london: 1,
              arrowGlacier: 1,
              grayGlacier: 1,
              merge: 1,
              shanghai: 1,
              cancun: 1,
              prague: 1,
            },
          },
        }),
      },
    },

    localhost: {
      chainId: FORKING_NETWORK_DATA?.chainId ?? NetworkData.hardhat.chainId,
      url: LOCALHOST_URL,
      accounts: {
        mnemonic: DEFAULT_MNEMONIC,
        count: 40,
      },
      loggingEnabled: true,
      gasPrice: FORKING_NETWORK_DATA?.chainId === 8217 || FORKING_NETWORK_DATA?.chainId === 1001 ? 50e9 : 1e9, // Use higher gas price for Kaia (mainnet and testnet)
    },

    'coredao-testnet': {
      ...loadNetworkConfig('COREDAO_TESTNET', NetworkData['coredao-testnet'].defaultRpcUrl),

      // timeout: 3_600_000,
      // gasMultiplier: 1.2,
    },

    'kaia-testnet': {
      ...loadNetworkConfig('KAIA_TESTNET', NetworkData['kaia-testnet'].defaultRpcUrl),
    },
    'kaia-mainnet': {
      ...loadNetworkConfig('KAIA_MAINNET', NetworkData['kaia-mainnet'].defaultRpcUrl),
    },

    'moonbase-alpha': {
      ...loadNetworkConfig('MOONBASE_ALPHA', NetworkData['moonbase-alpha'].defaultRpcUrl),
    },
  },

  typechain: {
    target: 'ethers-v6',
    externalArtifacts: ['./external-artifacts/*/**/*.json'],
  },

  mocha: {
    timeout: 3_600_000,
    bail: process.argv.includes('--bail') || process.argv.includes('--b'),
  },

  tracer: {
    enabled: true,
    enableAllOpcodes: false,
    opcodes: ['CALL', 'DELEGATECALL', 'STATICCALL', 'LOG0', 'LOG1', 'LOG2', 'LOG3', 'LOG4'],
    // enableAllOpcodes: true,
  },
};

// read mnemonic, url, private key from .env
//  - <PREFIX>_RPC_URL
//  - <PREFIX>_ETHERSCAN_API_URL
//  - <PREFIX>_ETHERSCAN_API_KEY
//  - <PREFIX>_MNEMONIC: mnemonic phrase
//  - <PREFIX>_MNEMONIC_INITIAL_INDEX
//  - <PREFIX>_MNEMONIC_COUNT
//  - <PREFIX>_MNEMONIC_PATH
//  - <PREFIX>_MNEMONIC_PASSPHRASE
//  - <PREFIX>_PK_<N> where N = 0, 1, 2, ...
//  - <PREFIX>_<SOME_NAME>_PK where SOME_NAME is any string
function loadNetworkConfig(prefix: string, defaultRpcUrl?: string): Partial<NetworkUserConfig> {
  const getEnvVar = (name: string) => process.env[`${prefix}_${name}`];
  const ENV_VAR_NAMES = Object.keys(process.env).filter((k) => k.startsWith(`${prefix}_`));

  const rpcUrl = getEnvVar('RPC_URL') ?? defaultRpcUrl;

  const res: Partial<NetworkUserConfig> = {
    url: rpcUrl,
  };

  const pks: string[] = [];

  // check HD wallt
  const mnemonicPhrase = getEnvVar('MNEMONIC');

  if (mnemonicPhrase !== undefined) {
    const initialIndex = parseInt(getEnvVar('MNEMONIC_INITIAL_INDEX') ?? '0', 10);
    const count = parseInt(getEnvVar('MNEMONIC_COUNT') ?? '20', 10);
    const path = getEnvVar('MNEMONIC_PATH') ?? "m/44'/60'/0'/0";
    const passphrase = getEnvVar('MNEMONIC_PASSPHRASE');

    const hdnodeWallet = ethers.HDNodeWallet.fromMnemonic(Mnemonic.fromPhrase(mnemonicPhrase, passphrase), path);

    for (let i = 0; i < count; i++) {
      const wallet = hdnodeWallet.derivePath((initialIndex + i).toString());
      pks.push(wallet.privateKey);
    }
  }

  // check pk: <PREFIX>_PK_<N> where N = 0, 1, 2, ...
  for (let i = 0; i < 100; i++) {
    const indexedPk = getEnvVar(`PK_${i}`);
    if (indexedPk !== undefined) pks.push(indexedPk);
    else break;
  }

  // check pk: <PREFIX>_<SOME_NAME>_PK where SOME_NAME is any string
  for (const name of ENV_VAR_NAMES) {
    if (name.startsWith(`${prefix}_`) && name.endsWith('_PK')) {
      pks.push(process.env[name]!);
    }
  }

  if (pks.length === 0) {
    console.log(yellow(`No private keys found for ${prefix}. Use default mnemonic.`));
    res.accounts = { mnemonic: DEFAULT_MNEMONIC };
  } else {
    res.accounts = pks;
  }

  return res;
}

extendEnvironment((hre: HardhatRuntimeEnvironment) => {
  // eslint-disable-next-line @typescript-eslint/no-shadow
  const config = hre.network.config as HttpNetworkUserConfig;
  if (config?.url !== undefined && (config?.url === 'http://127.0.0.1:8545' || hre.network.name === 'localhost')) {
    if (LOCALHOST_DONT_USE_JSONRPC_PROVIDER) return;
    hre.ethers.provider = new hre.ethers.JsonRpcProvider(config.url) as any;
  }
});

export default config;
