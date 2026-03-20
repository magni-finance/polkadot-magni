// Contract address is not checked yet.
import { PriceSource, TokenMapping } from '../types';

/**
 * Chainlink price feed proxy addresses for different networks
 * These addresses are for the aggregator proxies that provide price data
 *
 * Network IDs:
 * - 1: Ethereum Mainnet
 * - 56: BSC Mainnet
 * - 137: Polygon
 * - 42161: Arbitrum One
 * - 10: Optimism
 * - 43114: Avalanche C-Chain
 */

export const chainlinkTokens: TokenMapping[] = [
  // Ethereum Mainnet
  {
    symbol: 'BTC',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c', // BTC/USD
  },
  {
    symbol: 'ETH',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419', // ETH/USD
  },
  {
    symbol: 'USDC',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6', // USDC/USD
  },
  {
    symbol: 'USDT',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x3E7d1eAB13ad0104d2750B8863b489D65364e32D', // USDT/USD
  },
  {
    symbol: 'DAI',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0xAed0c38402a5d19df6E4c03F4E2DceD6e29c1ee9', // DAI/USD
  },
  {
    symbol: 'LINK',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c', // LINK/USD
  },
  {
    symbol: 'AAVE',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x547a514d5e3769680Ce22B2361c10Ea13619e8a9', // AAVE/USD
  },
  {
    symbol: 'UNI',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x553303d460EE0afB37EdFf9bE42922D8FF63220e', // UNI/USD
  },
  {
    symbol: 'WBTC',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0xfdFD9C85aD200c506Cf9e21F1FD8dd01932FBB23', // WBTC/BTC (needs conversion)
  },
  {
    symbol: 'MATIC',
    source: PriceSource.CHAINLINK,
    chainId: 1,
    chainlinkProxyAddress: '0x7bAC85A8a13A4BcD8abb3eB7d6b4d632c5a57676', // MATIC/USD
  },

  // BSC Mainnet
  {
    symbol: 'BTC',
    source: PriceSource.CHAINLINK,
    chainId: 56,
    chainlinkProxyAddress: '0x264990fbd0A4796A3E3d8E37C4d5F87a3aCa5Ebf', // BTC/USD
  },
  {
    symbol: 'ETH',
    source: PriceSource.CHAINLINK,
    chainId: 56,
    chainlinkProxyAddress: '0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e', // ETH/USD
  },
  {
    symbol: 'BNB',
    source: PriceSource.CHAINLINK,
    chainId: 56,
    chainlinkProxyAddress: '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE', // BNB/USD
  },
  {
    symbol: 'USDC',
    source: PriceSource.CHAINLINK,
    chainId: 56,
    chainlinkProxyAddress: '0x51597f405303C4377E36123cBc172b13269EA163', // USDC/USD
  },
  {
    symbol: 'USDT',
    source: PriceSource.CHAINLINK,
    chainId: 56,
    chainlinkProxyAddress: '0xB97Ad0E74fa7d920791E90258A6E2085088b4320', // USDT/USD
  },
  {
    symbol: 'BUSD',
    source: PriceSource.CHAINLINK,
    chainId: 56,
    chainlinkProxyAddress: '0xcBb98864Ef56E9042e7d2efef76141f15731B82f', // BUSD/USD
  },

  // Polygon
  {
    symbol: 'BTC',
    source: PriceSource.CHAINLINK,
    chainId: 137,
    chainlinkProxyAddress: '0xc907E116054Ad103354f2D350FD2514433D57F6f', // BTC/USD
  },
  {
    symbol: 'ETH',
    source: PriceSource.CHAINLINK,
    chainId: 137,
    chainlinkProxyAddress: '0xF9680D99D6C9589e2a93a78A04A279e509205945', // ETH/USD
  },
  {
    symbol: 'MATIC',
    source: PriceSource.CHAINLINK,
    chainId: 137,
    chainlinkProxyAddress: '0xAB594600376Ec9fD91F8e885dADF0CE036862dE0', // MATIC/USD
  },
  {
    symbol: 'USDC',
    source: PriceSource.CHAINLINK,
    chainId: 137,
    chainlinkProxyAddress: '0xfE4A8cc5b5B2366C1B58Bea3858e81843581b2F7', // USDC/USD
  },
  {
    symbol: 'USDT',
    source: PriceSource.CHAINLINK,
    chainId: 137,
    chainlinkProxyAddress: '0x0A6513e40db6EB1b165753AD52E80663aeA50545', // USDT/USD
  },
  {
    symbol: 'DAI',
    source: PriceSource.CHAINLINK,
    chainId: 137,
    chainlinkProxyAddress: '0x4746DeC9e833A82EC7C2C1356372CcF2cfcD2F3D', // DAI/USD
  },

  // Arbitrum One
  {
    symbol: 'BTC',
    source: PriceSource.CHAINLINK,
    chainId: 42161,
    chainlinkProxyAddress: '0x6ce185860a4963106506C203335A2910413708e9', // BTC/USD
  },
  {
    symbol: 'ETH',
    source: PriceSource.CHAINLINK,
    chainId: 42161,
    chainlinkProxyAddress: '0x639Fe6ab55C921f74e7fac1ee960C0B6293ba612', // ETH/USD
  },
  {
    symbol: 'ARB',
    source: PriceSource.CHAINLINK,
    chainId: 42161,
    chainlinkProxyAddress: '0xb2A824043730FE05F3DA2efaFa1CBbe83fa548D6', // ARB/USD
  },
  {
    symbol: 'USDC',
    source: PriceSource.CHAINLINK,
    chainId: 42161,
    chainlinkProxyAddress: '0x50834F3163758fcC1Df9973b6e91f0F0F0434aD3', // USDC/USD
  },
  {
    symbol: 'USDT',
    source: PriceSource.CHAINLINK,
    chainId: 42161,
    chainlinkProxyAddress: '0x3f3f5dF88dC9F13eac63DF89EC16ef6e7E25DdE7', // USDT/USD
  },

  // Optimism
  {
    symbol: 'BTC',
    source: PriceSource.CHAINLINK,
    chainId: 10,
    chainlinkProxyAddress: '0xD702DD976Fb76Fffc2D3963D037dfDae5b04E593', // BTC/USD
  },
  {
    symbol: 'ETH',
    source: PriceSource.CHAINLINK,
    chainId: 10,
    chainlinkProxyAddress: '0x13e3Ee699D1909E989722E753853AE30b17e08c5', // ETH/USD
  },
  {
    symbol: 'OP',
    source: PriceSource.CHAINLINK,
    chainId: 10,
    chainlinkProxyAddress: '0x0D276FC14719f9292D5C1eA2198673d1f4269246', // OP/USD
  },
  {
    symbol: 'USDC',
    source: PriceSource.CHAINLINK,
    chainId: 10,
    chainlinkProxyAddress: '0x16a9FA2FDa030272Ce99B29CF780dFA30361E0f3', // USDC/USD
  },
  {
    symbol: 'USDT',
    source: PriceSource.CHAINLINK,
    chainId: 10,
    chainlinkProxyAddress: '0xECef79E109e997bCA29c1c0897ec9d7b03647F5E', // USDT/USD
  },

  // Avalanche C-Chain
  {
    symbol: 'BTC',
    source: PriceSource.CHAINLINK,
    chainId: 43114,
    chainlinkProxyAddress: '0x2779D32d5166BAaa2B2b658333bA7e6Ec0C65743', // BTC/USD
  },
  {
    symbol: 'ETH',
    source: PriceSource.CHAINLINK,
    chainId: 43114,
    chainlinkProxyAddress: '0x976B3D034E162d8bD72D6b9C989d545b839003b0', // ETH/USD
  },
  {
    symbol: 'AVAX',
    source: PriceSource.CHAINLINK,
    chainId: 43114,
    chainlinkProxyAddress: '0x0A77230d17318075983913bC2145DB16C7366156', // AVAX/USD
  },
  {
    symbol: 'USDC',
    source: PriceSource.CHAINLINK,
    chainId: 43114,
    chainlinkProxyAddress: '0xF096872672F44d6EBA71458D74fe67F9a77a23B9', // USDC/USD
  },
  {
    symbol: 'USDT',
    source: PriceSource.CHAINLINK,
    chainId: 43114,
    chainlinkProxyAddress: '0xEBE676ee90Fe1112671f19b6B7459bC678B67e8a', // USDT/USD
  },
];

// Helper function to get chainlink proxy address for a token on a specific chain
export function getChainlinkProxyAddress(symbol: string, chainId: number): string | undefined {
  const token = chainlinkTokens.find((t) => t.symbol === symbol && t.chainId === chainId);
  return token?.chainlinkProxyAddress;
}

// Helper function to get all supported tokens for a specific chain
export function getChainlinkTokensByChain(chainId: number): TokenMapping[] {
  return chainlinkTokens.filter((t) => t.chainId === chainId);
}

// Helper function to check if a token is supported on a chain
export function isChainlinkTokenSupported(symbol: string, chainId: number): boolean {
  return chainlinkTokens.some((t) => t.symbol === symbol && t.chainId === chainId);
}
