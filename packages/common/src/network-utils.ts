export interface NetworkDataType {
  chainId: number;
  defaultRpcUrl: string;
}

export const NetworkData = {
  hardhat: {
    chainId: 31337,
    defaultRpcUrl: 'http://localhost:8545',
  },

  /*
  https://docs.coredao.org/docs/Dev-Guide/core-wallet-config
  Network Name: Core Blockchain TestNet
  New RPC URL: https://rpc.test2.btcs.network
  Chain ID: 1114
  Currency Symbol: tCORE2
  Block Explorer URL: https://scan.test2.btcs.network
  Faucet: https://scan.test2.btcs.network/faucet
  Staking Website: https://stake.test2.btcs.network/
  */
  'coredao-testnet': {
    chainId: 1114,
    defaultRpcUrl: 'https://rpc.test2.btcs.network',
  },

  /**
   *
   * Network Name: Core Blockchain Mainnet
   * New RPC URL: https://rpc.ankr.com/core
   * Chain ID: 1116
   * Currency Symbol: CORE
   * Block Explorer URL: https://scan.coredao.org
   * Staking Website: https://stake.coredao.org/
   */

  /*
  from chainlist.org
  https://rpc.ankr.com/core	28111775	0.109s
  https://rpc.coredao.org	28111775	0.244s
  https://core.drpc.org	28111775	0.315s
  https://api.zan.top/core-mainnet	28111775	0.116s
  https://1rpc.io/core	28111775	0.129s
  https://rpc-core.icecreamswap.com	28111775	0.346s
  https://core.public.infstones.com


  from https://docs.coredao.org/docs/Dev-Guide/rpc-list#core-mainnet-1116-0x45c
  Core Mainnet (1116 (0x45c))
  wss://ws.coredao.org
  https://rpc.coredao.org
  https://rpcar.coredao.org (For Archive Node)

   */
  'coredao-mainnet': {
    chainId: 1116,
    defaultRpcUrl: 'https://rpc.ankr.com/core', // rate limit...
    // defaultRpcUrl: 'https://rpcar.coredao.org', // missing trie node...
    // defaultRpcUrl: 'https://1rpc.io/core', // missing trie node...
  },

  'kaia-mainnet': {
    chainId: 8217,
    defaultRpcUrl: 'https://public-en.node.kaia.io',
  },
  'kaia-testnet': {
    chainId: 1001,
    defaultRpcUrl: 'https://public-en-kairos.node.kaia.io',
  },

  /*
  Moonbase Alpha (Moonbeam Testnet)
  Chain ID: 1287
  Currency: DEV (18 decimals)
  RPC: https://rpc.api.moonbase.moonbeam.network
  Block Explorer: https://moonbase.moonscan.io/
  Faucet: https://faucet.moonbeam.network/
  xcTokens (real on Moonbeam mainnet): xcDOT, xcvDOT (Bifrost), xcLDOT (Acala)
  */
  'moonbase-alpha': {
    chainId: 1287,
    defaultRpcUrl: 'https://rpc.api.moonbase.moonbeam.network',
  },
} as const satisfies Record<string, NetworkDataType>;

export function getNetworkNameByChainId(chainId: number | bigint): string {
  for (const [networkName, networkData] of Object.entries(NetworkData)) {
    if (networkData.chainId === Number(chainId)) return networkName;
  }

  throw new Error(`Unknown chainId: ${chainId}`);
}

export function networkNameToDirName(networkName: string): string {
  return networkName.replace('_', '-');
}

export function networkNameFromDirName(networkName: string): string {
  return networkName.replace('-', '_');
}
