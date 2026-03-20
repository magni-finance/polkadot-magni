import { defineChain } from 'viem';
import type { Chain } from 'viem';
import { createConfig, http } from 'wagmi';
import { injected, metaMask } from 'wagmi/connectors';

import { DISABLED_NETWORK_IDS } from './config';

export const FORK_NETWORK_NAME = import.meta.env.VITE_FORK_NETWORK_NAME;

export const localhost = defineChain({
  ...(FORK_NETWORK_NAME === 'kaia-testnet'
    ? {
        // forked kaia testnet
        id: 1001,
        name: 'Localhost (Fork Kaia Kairos Testnet)',
        nativeCurrency: { name: 'tKaia', symbol: 'tKAIA', decimals: 18 },
      }
    : {
        id: 31337,
        name: 'Localhost',
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      }),

  rpcUrls: {
    default: {
      http: ['http://127.0.0.1:8545'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Etherscan (Localhost)',
      url: 'http://localhost',
      apiUrl: 'http://api.localhost/api',
    },
  },
  contracts: undefined,
  testnet: true,
});

// https://docs.coredao.org/docs/Dev-Guide/core-wallet-config
// Note: CoreDAO testnet RPC has CORS restrictions when accessed from browser
// The app will show CORS errors initially but will fall back to wallet provider after ~10-20 seconds
// This is expected behavior and doesn't affect functionality
export const coredao_testnet = defineChain({
  id: 1114,
  name: 'Core Testnet2',
  nativeCurrency: { name: 'tCore', symbol: 'tCORE2', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.test2.btcs.network'],
    },
  },
  blockExplorers: {
    default: {
      name: 'CoreDAO Testnet2 Explorer',
      url: 'https://scan.test2.btcs.network',
      apiUrl: 'https://api.test2.btcs.network',
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 1847951,
    },
  },
  testnet: true,
});

// https://docs.coredao.org/docs/Dev-Guide/core-wallet-config
// Note: CoreDAO testnet RPC has CORS restrictions when accessed from browser
// The app will show CORS errors initially but will fall back to wallet provider after ~10-20 seconds
// This is expected behavior and doesn't affect functionality
export const kaia_testnet = defineChain({
  id: 1001,
  name: 'Kaia Kairos Testnet',
  network: 'kairos',
  nativeCurrency: {
    decimals: 18,
    name: 'Kairos KAIA',
    symbol: 'KAIA',
  },
  rpcUrls: {
    default: {
      // http: ['https://public-en-kairos.node.kaia.io'],
      http: ['https://public-en-kairos.node.kaia.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'KaiaScan',
      url: 'https://kairos.kaiascan.io',
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 123390593,
    },
  },
  testnet: true,
});

// Moonbase Alpha — Moonbeam testnet (Polkadot parachain)
// xcTokens on Moonbeam mainnet: xcDOT, xcvDOT (Bifrost), xcLDOT (Acala)
export const moonbase_alpha = defineChain({
  id: 1287,
  name: 'Moonbase Alpha',
  nativeCurrency: { name: 'DEV', symbol: 'DEV', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc.api.moonbase.moonbeam.network'] },
  },
  blockExplorers: {
    default: {
      name: 'Moonscan',
      url: 'https://moonbase.moonscan.io',
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 1850686,
    },
  },
  testnet: true,
});

// 후보 체인 목록 (여기에 추가/삭제)
const candidateChains: readonly Chain[] = [
  localhost,
  // mainnet,
  // sepolia,
  // arbitrum,
  // optimism,
  // base,
  // coredao_testnet,
  // kaia_testnet,
  moonbase_alpha,
];

function isChainEnabled(chainId: number) {
  return !DISABLED_NETWORK_IDS.includes(String(chainId));
}

function ensureNonEmpty<T>(arr: readonly T[], fallback: T): [T, ...T[]] {
  return (arr.length === 0 ? [fallback] : arr) as [T, ...T[]];
}

// 동적으로 활성 체인만 필터링 (최소 1개 보장)
const filteredChains = candidateChains.filter((c) => isChainEnabled(c.id));
export const supportedChains = ensureNonEmpty(filteredChains, localhost);

if (supportedChains.length === 0) {
  console.warn('[wagmi] No enabled chains. Check VITE_ENABLED_NETWORK_IDS / VITE_DISABLED_NETWORK_IDS');
}

export const DEFAULT_CHAIN = supportedChains[0];

export const config = createConfig({
  chains: supportedChains,
  connectors: [injected(), metaMask()],
  transports: supportedChains.reduce(
    (acc, chain) => {
      // Use standard http transport for all chains
      // CoreDAO testnet CORS errors will be handled by wagmi's fallback to wallet provider
      acc[chain.id] = http();
      return acc;
    },
    {} as Record<number, ReturnType<typeof http>>,
  ),
});

declare module 'wagmi' {
  interface Register {
    config: typeof config;
  }
}
