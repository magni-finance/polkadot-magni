// Convenience factory function
import { PriceService } from './PriceService';
import { BlockchainFetcherConfig, PriceServiceConfig, PriceSource } from './types';

// Main exports
export * from './PriceService';
export * from './config';
export * from './fetchers';
export * from './types';

/**
 * Create a pre-configured PriceService instance
 */
export function createPriceService(options: {
  coinGeckoApiKey?: string;
  coinMarketCapApiKey?: string;
  pythEndpoint?: string;
  chainlinkConfig?: {
    rpcUrl: string;
    chainId: number;
    tickerToProxyMap: Map<string, string>;
  };
  oraklConfig?: {
    rpcUrl: string;
    chainId: number;
    tickerToProxyMap: Map<string, string>;
  };
  customConfig?:
    | {
        rpcUrl: string;
        definitions: any[]; // CustomFetcherDefinition[]
      }
    | Array<{
        rpcUrl: string;
        definitions: any[]; // CustomFetcherDefinition[]
      }>;
  enableCache?: boolean;
  cacheTTL?: number;
  defaultSource?: PriceSource;
}): PriceService {
  const config: PriceServiceConfig = {
    defaultSource: options.defaultSource ?? PriceSource.COINGECKO,
    fallbackSources: [PriceSource.COINGECKO, PriceSource.PYTH],
    cacheEnabled: options.enableCache !== false,
    cacheTTL: options.cacheTTL ?? 60,
    fetchers: {},
  };

  // Always enable CoinGecko (no API key required for basic usage)
  config.fetchers[PriceSource.COINGECKO] = {
    timeout: 10000,
    retryAttempts: 3,
    retryDelay: 1000,
  };

  // Enable CoinMarketCap if API key provided
  if (options.coinMarketCapApiKey !== undefined) {
    config.fetchers[PriceSource.COINMARKETCAP] = {
      apiKey: options.coinMarketCapApiKey,
      timeout: 10000,
      retryAttempts: 3,
      retryDelay: 1000,
    };
  }

  // Enable Pyth (no API key required)
  config.fetchers[PriceSource.PYTH] = {
    endpoint: options.pythEndpoint,
    timeout: 10000,
    retryAttempts: 3,
    retryDelay: 1000,
  };

  // Enable Chainlink if configuration provided
  if (options.chainlinkConfig !== undefined) {
    const chainlinkConfig: BlockchainFetcherConfig = {
      rpcUrl: options.chainlinkConfig.rpcUrl,
      chainId: options.chainlinkConfig.chainId,
      tickerToProxyMap: options.chainlinkConfig.tickerToProxyMap,
      timeout: 10000,
      retryAttempts: 3,
      retryDelay: 1000,
    };
    config.fetchers[PriceSource.CHAINLINK] = chainlinkConfig;
  }

  // Enable Orakl if configuration provided
  if (options.oraklConfig !== undefined) {
    const oraklConfig: BlockchainFetcherConfig = {
      rpcUrl: options.oraklConfig.rpcUrl,
      chainId: options.oraklConfig.chainId,
      tickerToProxyMap: options.oraklConfig.tickerToProxyMap,
      timeout: 10000,
      retryAttempts: 3,
      retryDelay: 1000,
    };
    config.fetchers[PriceSource.ORAKL] = oraklConfig;
  }

  // Enable Custom Contract fetcher(s) if configuration provided
  if (options.customConfig !== undefined) {
    if (Array.isArray(options.customConfig)) {
      // Array of configs for multiple RPC endpoints
      config.fetchers[PriceSource.CUSTOM] = options.customConfig.map((cfg) => ({
        rpcUrl: cfg.rpcUrl,
        definitions: cfg.definitions,
        timeout: 10000,
        retryAttempts: 3,
        retryDelay: 1000,
      }));
    } else {
      // Single config for backward compatibility
      config.fetchers[PriceSource.CUSTOM] = {
        rpcUrl: options.customConfig.rpcUrl,
        definitions: options.customConfig.definitions,
        timeout: 10000,
        retryAttempts: 3,
        retryDelay: 1000,
      };
    }
  }

  return new PriceService(config);
}
