import { PriceSource, TokenMapping } from '../types';

export const coingeckoTokens: TokenMapping[] = [
  // Major cryptocurrencies
  {
    symbol: 'BTC/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'bitcoin',
  },
  {
    symbol: 'ETH/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'ethereum',
  },
  {
    symbol: 'BNB/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'binancecoin',
  },
  {
    symbol: 'SOL/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'solana',
  },
  {
    symbol: 'ADA/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'cardano',
  },
  {
    symbol: 'XRP/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'ripple',
  },
  {
    symbol: 'DOT/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'polkadot',
  },
  {
    symbol: 'DOGE/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'dogecoin',
  },

  // Stablecoins
  {
    symbol: 'USDT/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'tether',
  },
  {
    symbol: 'USDC/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'usd-coin',
  },
  {
    symbol: 'DAI/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'dai',
  },
  {
    symbol: 'BUSD/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'binance-usd',
  },

  // DeFi tokens
  {
    symbol: 'UNI/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'uniswap',
  },
  {
    symbol: 'LINK/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'chainlink',
  },
  {
    symbol: 'AAVE/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'aave',
  },
  {
    symbol: 'SUSHI/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'sushi',
  },
  {
    symbol: 'COMP/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'compound-governance-token',
  },
  {
    symbol: 'MKR/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'maker',
  },
  {
    symbol: 'SNX/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'havven',
  },
  {
    symbol: 'CRV/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'curve-dao-token',
  },

  // Layer 2 / Alternative chains
  {
    symbol: 'MATIC/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'matic-network',
  },
  {
    symbol: 'AVAX/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'avalanche-2',
  },
  {
    symbol: 'ATOM/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'cosmos',
  },
  {
    symbol: 'FTM/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'fantom',
  },
  {
    symbol: 'NEAR/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'near',
  },

  // Wrapped tokens
  {
    symbol: 'WBTC/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'wrapped-bitcoin',
  },
  {
    symbol: 'WETH/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'weth',
  },

  // Other popular tokens
  {
    symbol: 'SHIB/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'shiba-inu',
  },
  {
    symbol: 'LTC/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'litecoin',
  },
  {
    symbol: 'TRX/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'tron',
  },
  {
    symbol: 'ALGO/USD',
    source: PriceSource.COINGECKO,
    coingeckoId: 'algorand',
  },
];
