// eslint-disable-next-line import/no-extraneous-dependencies
import { ethers } from 'ethers';

import { PriceData, PriceFetchError, PriceFetcher, PriceFetcherConfig, PriceSource } from '../types';

interface ContractConfig {
  address: string;
  abi: any[];
  functionName: string;
  decimals?: number;
  functionArgs?: any[]; // Optional array of function arguments
}

interface CustomFetcherDefinition {
  symbol: string;
  contractConfig: ContractConfig;
  priceExtractor: (result: any) => number;
  // Optional function to dynamically generate arguments
  argGenerator?: () => any[] | Promise<any[]>;
}

interface CustomContractConfig extends PriceFetcherConfig {
  rpcUrl: string;
  definitions: CustomFetcherDefinition[];
}

type CustomContractConfigs = CustomContractConfig | CustomContractConfig[];

interface PriceCache {
  data: PriceData;
  expiresAt: number;
}

// Internal fetcher class that manages a single RPC endpoint
class InternalCustomFetcher {
  private readonly _provider: ethers.JsonRpcProvider;
  private readonly _timeout: number;
  private readonly _retryAttempts: number;
  private readonly _retryDelay: number;
  private readonly _definitions: Map<string, CustomFetcherDefinition>;
  private readonly _contractCache: Map<string, ethers.Contract>;
  private readonly _priceCache: Map<string, PriceCache>;
  private _cacheTTL: number;
  private _rateLimitDelay: number;
  private _lastRpcCallTime: number;

  constructor(config: CustomContractConfig) {
    this._provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this._timeout = config.timeout ?? 10000;
    this._retryAttempts = config.retryAttempts ?? 3;
    this._retryDelay = config.retryDelay ?? 1000;
    this._definitions = new Map();
    this._contractCache = new Map();
    this._priceCache = new Map();
    this._cacheTTL = 60000; // 1 minute cache by default
    this._rateLimitDelay = 100; // 100ms between RPC calls
    this._lastRpcCallTime = 0;

    // Initialize definitions map
    for (const def of config.definitions) {
      this._definitions.set(def.symbol, def);
    }
  }

  public isSupported(symbol: string): boolean {
    return this._definitions.has(symbol);
  }

  public addDefinition(definition: CustomFetcherDefinition): void {
    this._definitions.set(definition.symbol, definition);
    // Clear any cached contract for this symbol to ensure fresh instance
    const cacheKey = this._getCacheKey(definition);
    this._contractCache.delete(cacheKey);
  }

  public removeDefinition(symbol: string): void {
    const definition = this._definitions.get(symbol);
    if (definition !== undefined) {
      const cacheKey = this._getCacheKey(definition);
      this._contractCache.delete(cacheKey);
      this._definitions.delete(symbol);
      this._priceCache.delete(symbol);
    }
  }

  public getAllDefinitions(): Map<string, CustomFetcherDefinition> {
    return new Map(this._definitions);
  }

  public getProvider(): ethers.JsonRpcProvider {
    return this._provider;
  }

  public getContractCacheSize(): number {
    return this._contractCache.size;
  }

  public getCacheSize(): number {
    return this._priceCache.size;
  }

  public clearCache(symbol?: string): void {
    if (symbol !== undefined) {
      this._priceCache.delete(symbol);
    } else {
      this._priceCache.clear();
    }
  }

  public setCacheTTL(ttl: number): void {
    this._cacheTTL = ttl;
  }

  public setRateLimitDelay(ms: number): void {
    this._rateLimitDelay = ms;
  }

  private _getCacheKey(definition: CustomFetcherDefinition): string {
    return `${definition.contractConfig.address}_${definition.contractConfig.functionName}`;
  }

  private _getOrCreateContract(definition: CustomFetcherDefinition): ethers.Contract {
    const cacheKey = this._getCacheKey(definition);

    let contract = this._contractCache.get(cacheKey);
    if (contract === undefined) {
      // Create the contract instance directly from the config
      contract = new ethers.Contract(definition.contractConfig.address, definition.contractConfig.abi, this._provider);
      this._contractCache.set(cacheKey, contract);
    }

    return contract;
  }

  private async _enforceRateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastCall = now - this._lastRpcCallTime;
    if (timeSinceLastCall < this._rateLimitDelay) {
      await this._delay(this._rateLimitDelay - timeSinceLastCall);
    }
    this._lastRpcCallTime = Date.now();
  }

  private _getCachedPrice(symbol: string): PriceData | null {
    const cached = this._priceCache.get(symbol);
    if (cached !== undefined && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    if (cached !== undefined) {
      this._priceCache.delete(symbol);
    }
    return null;
  }

  private _setCachedPrice(symbol: string, priceData: PriceData): void {
    this._priceCache.set(symbol, {
      data: priceData,
      expiresAt: Date.now() + this._cacheTTL,
    });
  }

  private _delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public async fetchPrice(symbol: string): Promise<PriceData> {
    // Check cache first
    const cached = this._getCachedPrice(symbol);
    if (cached !== null) {
      return cached;
    }

    const definition = this._definitions.get(symbol);
    if (definition === undefined) {
      throw new PriceFetchError(`No custom contract definition configured for ${symbol}`, PriceSource.CUSTOM, symbol);
    }

    let lastError: Error | undefined;
    for (let attempt = 0; attempt < this._retryAttempts; attempt++) {
      try {
        await this._enforceRateLimit();

        // Get or create cached contract instance
        const contract = this._getOrCreateContract(definition);

        // Set up timeout promise
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('RPC call timeout')), this._timeout);
        });

        // Get function arguments (static or dynamically generated)
        let args: any[] = [];
        if (definition.argGenerator !== undefined) {
          args = await definition.argGenerator();
        } else if (definition.contractConfig.functionArgs !== undefined) {
          args = definition.contractConfig.functionArgs;
        }

        // Call the contract function with arguments
        const contractCall =
          args.length > 0
            ? contract.getFunction(definition.contractConfig.functionName).staticCall(...args)
            : contract.getFunction(definition.contractConfig.functionName).staticCall();
        const result = await Promise.race([contractCall, timeoutPromise]);

        // Extract price using the provided extractor function
        const price = definition.priceExtractor(result);

        if (price <= 0 || !isFinite(price)) {
          throw new Error(`Invalid price returned: ${price}`);
        }

        const priceData: PriceData = {
          symbol,
          price,
          timestamp: Date.now(),
          source: PriceSource.CUSTOM,
          currency: 'USD',
        };

        // Cache the result
        this._setCachedPrice(symbol, priceData);

        return priceData;
      } catch (error) {
        console.error(`[Custom] Error fetching price for ${symbol} (attempt ${attempt + 1}):`, error);
        lastError = error as Error;
        if (attempt < this._retryAttempts - 1) {
          await this._delay(this._retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw new PriceFetchError(
      `Failed to fetch custom contract price after ${this._retryAttempts} attempts`,
      PriceSource.CUSTOM,
      symbol,
      lastError,
    );
  }
}

export class CustomContractFetcher implements PriceFetcher {
  private readonly _subFetchers: InternalCustomFetcher[];
  private readonly _symbolToFetcherMap: Map<string, InternalCustomFetcher>;

  constructor(configs: CustomContractConfigs) {
    this._subFetchers = [];
    this._symbolToFetcherMap = new Map();

    // Normalize to array format
    const configArray = Array.isArray(configs) ? configs : [configs];

    if (configArray.length === 0) {
      throw new Error('At least one configuration is required for CustomContractFetcher');
    }

    // For single config, validate upfront
    if (!Array.isArray(configs)) {
      if (configs.rpcUrl.length === 0) {
        throw new Error('RPC URL is required for CustomContractFetcher');
      }
      if (configs.definitions === undefined || configs.definitions.length === 0) {
        throw new Error('At least one definition is required for CustomContractFetcher');
      }
    }

    // Create sub-fetchers for each config
    for (const config of configArray) {
      if (config.rpcUrl.length === 0) {
        throw new Error('RPC URL is required for each CustomContractFetcher configuration');
      }

      if (config.definitions === undefined) {
        config.definitions = []; // Allow empty definitions array
      }

      const subFetcher = new InternalCustomFetcher(config);
      this._subFetchers.push(subFetcher);

      // Map symbols to their respective fetchers
      for (const def of config.definitions) {
        if (this._symbolToFetcherMap.has(def.symbol)) {
          console.warn(`Symbol ${def.symbol} already registered with another fetcher, overwriting...`);
        }
        this._symbolToFetcherMap.set(def.symbol, subFetcher);
      }
    }
  }

  public getName(): PriceSource {
    return PriceSource.CUSTOM;
  }

  public isSupported(symbol: string): boolean {
    return this._symbolToFetcherMap.has(symbol);
  }

  public addDefinition(definition: CustomFetcherDefinition, fetcherIndex: number = 0): void {
    if (fetcherIndex >= this._subFetchers.length) {
      throw new Error(
        `Fetcher index ${fetcherIndex} out of range. Only ${this._subFetchers.length} fetchers available.`,
      );
    }

    const subFetcher = this._subFetchers[fetcherIndex];
    subFetcher.addDefinition(definition);
    this._symbolToFetcherMap.set(definition.symbol, subFetcher);
  }

  public removeDefinition(symbol: string): void {
    const fetcher = this._symbolToFetcherMap.get(symbol);
    if (fetcher !== undefined) {
      fetcher.removeDefinition(symbol);
      this._symbolToFetcherMap.delete(symbol);
    }
  }

  public getAllDefinitions(): Map<string, CustomFetcherDefinition> {
    const allDefinitions = new Map<string, CustomFetcherDefinition>();
    for (const fetcher of this._subFetchers) {
      const defs = fetcher.getAllDefinitions();
      for (const [symbol, def] of defs) {
        allDefinitions.set(symbol, def);
      }
    }
    return allDefinitions;
  }

  public getProvider(fetcherIndex: number = 0): ethers.JsonRpcProvider {
    if (fetcherIndex >= this._subFetchers.length) {
      throw new Error(`Fetcher index ${fetcherIndex} out of range`);
    }
    return this._subFetchers[fetcherIndex].getProvider();
  }

  public getProviders(): ethers.JsonRpcProvider[] {
    return this._subFetchers.map((f) => f.getProvider());
  }

  public getContractCacheSize(): number {
    return this._subFetchers.reduce((sum, f) => sum + f.getContractCacheSize(), 0);
  }

  public getCacheSize(): number {
    return this._subFetchers.reduce((sum, f) => sum + f.getCacheSize(), 0);
  }

  public clearCache(symbol?: string): void {
    if (symbol !== undefined) {
      const fetcher = this._symbolToFetcherMap.get(symbol);
      if (fetcher !== undefined) {
        fetcher.clearCache(symbol);
      }
    } else {
      for (const fetcher of this._subFetchers) {
        fetcher.clearCache();
      }
    }
  }

  public setCacheTTL(ttl: number): void {
    if (ttl < 0) {
      throw new Error('Cache TTL must be non-negative');
    }
    for (const fetcher of this._subFetchers) {
      fetcher.setCacheTTL(ttl);
    }
  }

  public setRateLimitDelay(ms: number): void {
    if (ms < 0) {
      throw new Error('Rate limit delay must be non-negative');
    }
    for (const fetcher of this._subFetchers) {
      fetcher.setRateLimitDelay(ms);
    }
  }

  public async fetchPrice(symbol: string): Promise<PriceData> {
    const fetcher = this._symbolToFetcherMap.get(symbol);
    if (fetcher === undefined) {
      console.error('[Custom] No fetcher found for', symbol);
      throw new PriceFetchError(`No custom contract definition configured for ${symbol}`, PriceSource.CUSTOM, symbol);
    }

    return fetcher.fetchPrice(symbol);
  }

  public async fetchPrices(symbols: string[]): Promise<PriceData[]> {
    const results: PriceData[] = [];
    const errors: Array<{ symbol: string; error: Error }> = [];

    // Group symbols by fetcher to potentially optimize in future
    for (const symbol of symbols) {
      try {
        const priceData = await this.fetchPrice(symbol);
        results.push(priceData);
      } catch (error) {
        errors.push({ symbol, error: error as Error });
      }
    }

    if (errors.length > 0 && results.length === 0) {
      const errorMessages = errors.map((e) => `${e.symbol}: ${e.error.message}`).join(', ');
      throw new PriceFetchError(`Failed to fetch any prices: ${errorMessages}`, PriceSource.CUSTOM, symbols.join(','));
    }

    return results;
  }

  public getSubFetcherCount(): number {
    return this._subFetchers.length;
  }

  public getSubFetcher(index: number): InternalCustomFetcher | undefined {
    return this._subFetchers[index];
  }

  // Helper method to create a simple definition for common oracle patterns
  public static createSimpleOracleDefinition(
    symbol: string,
    contractAddress: string,
    abi: any[],
    priceFunctionName: string = 'latestAnswer',
    decimals: number = 18,
    functionArgs?: any[],
  ): CustomFetcherDefinition {
    return {
      symbol,
      contractConfig: {
        address: contractAddress,
        abi,
        functionName: priceFunctionName,
        decimals,
        functionArgs,
      },
      priceExtractor: (result: any) => {
        // Handle both BigInt and number results
        const rawValue = typeof result === 'bigint' ? result : BigInt(result);
        return Number(rawValue) / Math.pow(10, decimals);
      },
    };
  }
}

export type { CustomFetcherDefinition, CustomContractConfig };
