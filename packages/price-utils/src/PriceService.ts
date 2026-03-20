import {
  chainlinkTokens,
  coingeckoTokens,
  coinmarketcapTokens,
  getAvailableSourcesForToken,
  getBestSourceForToken,
  pythTokens,
} from './config/token-mappings';
import { ChainlinkFetcher } from './fetchers/chainlink';
import { CoinGeckoFetcher } from './fetchers/coingecko';
import { CoinMarketCapFetcher } from './fetchers/coinmarketcap';
import { CustomContractFetcher } from './fetchers/custom-contract';
import { OraklFetcher } from './fetchers/orakl';
import { PythFetcher } from './fetchers/pyth';
import {
  BlockchainFetcherConfig,
  CustomContractFetcherConfigs,
  PriceData,
  PriceFetchError,
  PriceFetcher,
  PriceFetcherConfig,
  PriceServiceConfig,
  PriceSource,
} from './types';

interface CacheEntry {
  data: PriceData;
  expiry: number;
}

export class PriceService {
  private _fetchers: Map<PriceSource, PriceFetcher>;
  private _cache: Map<string, CacheEntry>;
  private _config: PriceServiceConfig;
  private _sourceBySymbol: Map<string, PriceSource>;

  constructor(config: PriceServiceConfig) {
    this._config = config;
    this._fetchers = new Map();
    this._cache = new Map();
    this._sourceBySymbol = new Map();

    this._initializeFetchers();
  }

  private _initializeFetchers(): void {
    // Initialize CoinGecko fetcher
    if (this._config.fetchers[PriceSource.COINGECKO] !== undefined) {
      const supportedSymbols = coingeckoTokens.map((t) => t.symbol);
      const fetcherConfig = this._config.fetchers[PriceSource.COINGECKO] as PriceFetcherConfig;

      this._fetchers.set(PriceSource.COINGECKO, new CoinGeckoFetcher(fetcherConfig, supportedSymbols));
    }

    // Initialize CoinMarketCap fetcher
    if (this._config.fetchers[PriceSource.COINMARKETCAP] !== undefined) {
      const supportedSymbols = coinmarketcapTokens.map((t) => t.symbol);
      const fetcherConfig = this._config.fetchers[PriceSource.COINMARKETCAP] as PriceFetcherConfig;

      this._fetchers.set(PriceSource.COINMARKETCAP, new CoinMarketCapFetcher(fetcherConfig, supportedSymbols));
    }

    // Initialize Pyth fetcher
    if (this._config.fetchers[PriceSource.PYTH] !== undefined) {
      const supportedSymbols = pythTokens.map((t) => t.symbol);
      const priceFeedIds = new Map(pythTokens.map((t) => [t.symbol, t.pythPriceFeedId!]));
      const fetcherConfig = this._config.fetchers[PriceSource.PYTH] as PriceFetcherConfig;

      this._fetchers.set(PriceSource.PYTH, new PythFetcher(fetcherConfig, supportedSymbols, priceFeedIds));
    }

    // Initialize Chainlink fetcher
    if (this._config.fetchers[PriceSource.CHAINLINK] !== undefined) {
      const config = this._config.fetchers[PriceSource.CHAINLINK] as BlockchainFetcherConfig;

      // Ensure required blockchain config is provided
      // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions
      if (!config.rpcUrl || !config.chainId || !config.tickerToProxyMap) {
        console.warn('Chainlink fetcher requires rpcUrl, chainId, and tickerToProxyMap');
      } else {
        Object.keys(config.tickerToProxyMap).forEach((symbol) => {
          this._sourceBySymbol.set(symbol, PriceSource.CHAINLINK);
        });
        this._fetchers.set(
          PriceSource.CHAINLINK,
          new ChainlinkFetcher({
            rpcUrl: config.rpcUrl,
            chainId: config.chainId,
            tickerToProxyMap: config.tickerToProxyMap,
            timeout: config.timeout,
            retryAttempts: config.retryAttempts,
            retryDelay: config.retryDelay,
          }),
        );
      }
    }

    // Initialize Orakl fetcher
    if (this._config.fetchers[PriceSource.ORAKL] !== undefined) {
      const config = this._config.fetchers[PriceSource.ORAKL] as BlockchainFetcherConfig;

      // Ensure required blockchain config is provided
      // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions
      if (!config.rpcUrl || !config.chainId || !config.tickerToProxyMap) {
        console.warn('Orakl fetcher requires rpcUrl, chainId, and tickerToProxyMap');
      } else {
        Object.keys(config.tickerToProxyMap).forEach((symbol) => {
          this._sourceBySymbol.set(symbol, PriceSource.ORAKL);
        });

        this._fetchers.set(
          PriceSource.ORAKL,
          new OraklFetcher({
            rpcUrl: config.rpcUrl,
            chainId: config.chainId,
            tickerToProxyMap: config.tickerToProxyMap,
            timeout: config.timeout,
            retryAttempts: config.retryAttempts,
            retryDelay: config.retryDelay,
          }),
        );
      }
    }

    // Initialize Custom Contract fetcher(s)
    if (this._config.fetchers[PriceSource.CUSTOM] !== undefined) {
      const config = this._config.fetchers[PriceSource.CUSTOM] as CustomContractFetcherConfigs;

      // Handle both single config and array of configs
      const configs = Array.isArray(config) ? config : [config];

      // Validate all configs
      const validConfigs = configs.filter((cfg: any) => {
        // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions
        if (!cfg.rpcUrl || !cfg.definitions) {
          console.warn('Custom fetcher config requires rpcUrl and definitions, skipping invalid config');
          return false;
        }
        return true;
      });

      if (validConfigs.length > 0) {
        configs.forEach((config_) => {
          config_.definitions.forEach((definition) => {
            this._sourceBySymbol.set(definition.symbol, PriceSource.CUSTOM);
          });
        });

        // Pass all valid configs to CustomContractFetcher
        this._fetchers.set(
          PriceSource.CUSTOM,
          new CustomContractFetcher(validConfigs.length === 1 ? validConfigs[0] : validConfigs),
        );
      }
    }
  }

  /**
   * Fetch price for a single token
   */
  public async getPrice(symbol: string, preferredSource?: PriceSource): Promise<PriceData> {
    // Check cache first
    if (this._config.cacheEnabled ?? false) {
      const cached = this._getCachedPrice(symbol);
      if (cached !== null) {
        return cached;
      }
    }

    // Determine which source to use
    let source = preferredSource;

    if (source === undefined) {
      // First try to get from static mappings
      source = getBestSourceForToken(symbol);

      // If not in static mappings, check dynamic fetchers
      if (source === undefined) {
        // Check if any initialized fetcher supports this symbol
        for (const [fetcherSource, fetcher] of this._fetchers) {
          if (fetcher.isSupported(symbol)) {
            source = fetcherSource;
            break;
          }
        }
      }

      // Fall back to default source if still not found
      if (source === undefined) {
        console.warn(`Falling back to default source ${this._config.defaultSource} for ${symbol}`);

        source = this._config.defaultSource;
      }
    }

    if (source === undefined) {
      throw new Error(`No price source available for ${symbol}`);
    }

    // Try primary source
    try {
      const price = await this._fetchFromSource(symbol, source);
      this._cachePrice(price);
      return price;
    } catch (error) {
      console.warn(`Failed to fetch price from ${source} for ${symbol}: ${(error as Error).message}`);

      // Try fallback sources
      if (this._config.fallbackSources !== undefined) {
        for (const fallbackSource of this._config.fallbackSources) {
          if (fallbackSource === source) continue; // Skip the source that just failed

          try {
            const price = await this._fetchFromSource(symbol, fallbackSource);
            this._cachePrice(price);
            return price;
          } catch (fallbackError) {
            console.error(`Failed to fetch price from fallback source ${fallbackSource} for ${symbol}:`, fallbackError);
            // Continue to next fallback
            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
            fallbackError;
            continue;
          }
        }
      }

      // All sources failed
      throw new PriceFetchError(`Failed to fetch price from all available sources`, source, symbol, error as Error);
    }
  }

  /**
   * Fetch prices for multiple tokens
   */
  public async getPrices(symbols: string[], preferredSource?: PriceSource): Promise<Map<string, PriceData>> {
    const results = new Map<string, PriceData>();
    const errors: Array<{ symbol: string; error: Error }> = [];

    // Group symbols by best source for batch fetching
    const symbolsBySource = new Map<PriceSource, string[]>();

    for (const symbol of symbols) {
      // Check cache first
      if (this._config.cacheEnabled ?? false) {
        const cached = this._getCachedPrice(symbol);
        if (cached !== null) {
          results.set(symbol, cached);
          continue;
        }
      }

      // Determine source
      let source = this._sourceBySymbol.get(symbol) ?? preferredSource;

      if (source === undefined) {
        // First try to get from static mappings
        source = getBestSourceForToken(symbol);

        // If not in static mappings, check dynamic fetchers
        if (source === undefined) {
          // Check if any initialized fetcher supports this symbol
          for (const [fetcherSource, fetcher] of this._fetchers) {
            if (fetcher.isSupported(symbol)) {
              source = fetcherSource;
              break;
            }
          }
        }

        // Fall back to default source if still not found
        if (source === undefined) {
          source = this._config.defaultSource;
        }
      }

      if (source === undefined) {
        errors.push({
          symbol,
          error: new Error(`No price source available for ${symbol}`),
        });
        continue;
      }

      if (!symbolsBySource.has(source)) {
        symbolsBySource.set(source, []);
      }
      symbolsBySource.get(source)!.push(symbol);
    }

    // Fetch from each source
    for (const [source, sourceSymbols] of symbolsBySource) {
      try {
        const fetcher = this._fetchers.get(source);
        if (fetcher === undefined) {
          throw new Error(`Fetcher not initialized for ${source}`);
        }

        const prices = await fetcher.fetchPrices(sourceSymbols);
        for (const price of prices) {
          results.set(price.symbol, price);
          this._cachePrice(price);
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (error) {
        // Try fallback for failed symbols
        for (const failedSymbol of sourceSymbols) {
          try {
            const price = await this.getPrice(failedSymbol);
            results.set(failedSymbol, price);
          } catch (symbolError) {
            errors.push({
              symbol: failedSymbol,
              error: symbolError as Error,
            });
          }
        }
      }
    }

    if (errors.length > 0 && results.size === 0) {
      throw new Error(`Failed to fetch any prices. Errors: ${JSON.stringify(errors)}`);
    }

    return results;
  }

  /**
   * Get available sources for a token
   */
  public getAvailableSources(symbol: string): PriceSource[] {
    // First get static mappings
    const staticSources = getAvailableSourcesForToken(symbol);

    // Then check dynamic fetchers
    const dynamicSources: PriceSource[] = [];
    for (const [source, fetcher] of this._fetchers) {
      if (!staticSources.includes(source) && fetcher.isSupported(symbol)) {
        dynamicSources.push(source);
      }
    }

    return [...staticSources, ...dynamicSources];
  }

  /**
   * Check if a token is supported by any source
   */
  public isSupported(symbol: string): boolean {
    // Check static mappings first
    if (getAvailableSourcesForToken(symbol).length > 0) {
      return true;
    }

    // Check dynamic fetchers
    for (const [, fetcher] of this._fetchers) {
      if (fetcher.isSupported(symbol)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Clear the price cache
   */
  public clearCache(): void {
    this._cache.clear();
  }

  private async _fetchFromSource(symbol: string, source: PriceSource): Promise<PriceData> {
    const fetcher = this._fetchers.get(source);
    if (fetcher === undefined) {
      throw new Error(`Fetcher not initialized for ${source}`);
    }

    if (!fetcher.isSupported(symbol)) {
      throw new Error(`Token ${symbol} not supported by ${source}`);
    }

    return fetcher.fetchPrice(symbol);
  }

  private _getCachedPrice(symbol: string): PriceData | null {
    const cached = this._cache.get(symbol);
    if (cached === undefined) {
      return null;
    }

    if (Date.now() > cached.expiry) {
      this._cache.delete(symbol);
      return null;
    }

    return cached.data;
  }

  private _cachePrice(price: PriceData): void {
    if (!(this._config.cacheEnabled ?? false)) {
      return;
    }

    const ttl = (this._config.cacheTTL ?? 60) * 1000; // Convert to milliseconds
    this._cache.set(price.symbol, {
      data: price,
      expiry: Date.now() + ttl,
    });
  }

  /**
   * Get statistics about the service
   */
  public getStats(): {
    activeFetchers: PriceSource[];
    cacheSize: number;
    supportedTokens: number;
  } {
    return {
      activeFetchers: Array.from(this._fetchers.keys()),
      cacheSize: this._cache.size,
      supportedTokens: new Set([
        ...coingeckoTokens.map((t) => t.symbol),
        ...coinmarketcapTokens.map((t) => t.symbol),
        ...pythTokens.map((t) => t.symbol),
        ...chainlinkTokens.map((t) => t.symbol),
        // Note: Orakl tokens are dynamically configured
      ]).size,
    };
  }

  /**
   * Register a custom contract fetcher definition
   * This allows adding custom price sources dynamically
   * @param definition - The custom fetcher definition to add
   * @param fetcherIndex - Optional index of the sub-fetcher to add to (default: 0)
   */
  public registerCustomContractDefinition(definition: any, fetcherIndex: number = 0): void {
    const customFetcher = this._fetchers.get(PriceSource.CUSTOM) as CustomContractFetcher;
    if (customFetcher === undefined) {
      throw new Error('Custom fetcher not initialized. Add it to the config first.');
    }
    customFetcher.addDefinition(definition, fetcherIndex);
  }

  /**
   * Get the custom contract fetcher instance for advanced usage
   */
  public getCustomFetcher(): CustomContractFetcher | undefined {
    return this._fetchers.get(PriceSource.CUSTOM) as CustomContractFetcher;
  }
}
