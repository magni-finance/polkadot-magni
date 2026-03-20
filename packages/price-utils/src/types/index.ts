import { CustomFetcherDefinition } from '../fetchers/custom-contract';

export interface PriceData {
  symbol: string;
  price: number;
  timestamp: number;
  source: PriceSource;
  confidence?: number;
  currency: 'USD';
}

export enum PriceSource {
  COINGECKO = 'coingecko',
  COINMARKETCAP = 'coinmarketcap',
  PYTH = 'pyth',
  CHAINLINK = 'chainlink',
  ORAKL = 'orakl',
  CUSTOM = 'custom',
}

export interface PriceFetcher {
  fetchPrice(symbol: string): Promise<PriceData>;
  fetchPrices(symbols: string[]): Promise<PriceData[]>;
  isSupported(symbol: string): boolean;
  getName(): PriceSource;
}

export interface PriceFetcherConfig {
  apiKey?: string;
  endpoint?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  rpcUrl?: string; // For blockchain-based fetchers like Chainlink
}

export interface TokenMapping {
  symbol: string;
  source: PriceSource;
  sourceId?: string; // Some sources use different IDs than symbols
  chainId?: number;
  address?: string;
  pythPriceFeedId?: string; // Specific to Pyth
  coingeckoId?: string; // Specific to CoinGecko
  coinmarketcapId?: string; // Specific to CoinMarketCap
  chainlinkProxyAddress?: string; // Specific to Chainlink
  oraklProxyAddress?: string; // Specific to Orakl
}

export interface BlockchainFetcherConfig extends PriceFetcherConfig {
  chainId: number;
  tickerToProxyMap?: Map<string, string>;
}

export interface CustomContractFetcherConfig extends PriceFetcherConfig {
  rpcUrl: string;
  // definitions: any[]; // CustomFetcherDefinition[]
  definitions: CustomFetcherDefinition[];
}

export type CustomContractFetcherConfigs = CustomContractFetcherConfig | CustomContractFetcherConfig[];

export interface PriceServiceConfig {
  defaultSource?: PriceSource;
  fallbackSources?: PriceSource[];
  cacheEnabled?: boolean;
  cacheTTL?: number; // in seconds
  fetchers: {
    [key in PriceSource]?: PriceFetcherConfig | BlockchainFetcherConfig | CustomContractFetcherConfigs;
  };
}

export class PriceFetchError extends Error {
  constructor(
    message: string,
    public source: PriceSource,
    public symbol: string,
    public cause?: Error,
  ) {
    super(message);
    this.name = 'PriceFetchError';
  }
}
