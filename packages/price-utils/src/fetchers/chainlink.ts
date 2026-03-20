 
import { ethers } from 'ethers';

import { PriceData, PriceFetchError, PriceFetcher, PriceFetcherConfig, PriceSource } from '../types';

// Chainlink Aggregator V3 Interface ABI
const AGGREGATOR_V3_ABI = [
  'function decimals() external view returns (uint8)',
  'function description() external view returns (string)',
  'function version() external view returns (uint256)',
  'function latestRoundData() external view returns (uint80 roundId, int256 price, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function getRoundData(uint80 _roundId) external view returns (uint80 roundId, int256 price, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
];

interface ChainlinkRoundData {
  roundId: bigint;
  price: bigint;
  startedAt: bigint;
  updatedAt: bigint;
  answeredInRound: bigint;
}

interface PriceCache {
  data: PriceData;
  expiresAt: number;
}

export class ChainlinkFetcher implements PriceFetcher {
  private readonly _provider: ethers.JsonRpcProvider;
  private readonly _chainId: number;
  private readonly _timeout: number;
  private readonly _retryAttempts: number;
  private readonly _retryDelay: number;
  private readonly _tickerToProxyMap: Map<string, string>;
  private readonly _priceCache: Map<string, PriceCache>;
  private readonly _cacheTTL: number; // Cache time-to-live in milliseconds
  private readonly _maxStaleTime: number; // Max time to accept stale price data (in seconds)
  private readonly _rateLimitDelay: number; // Minimum delay between RPC calls in milliseconds
  private _lastRpcCallTime: number;

  constructor(config: PriceFetcherConfig & { chainId: number; tickerToProxyMap: Map<string, string> }) {
    if (config.rpcUrl === undefined) {
      throw new Error('RPC URL is required for ChainlinkFetcher');
    }

    if (config.tickerToProxyMap === undefined || config.tickerToProxyMap.size === 0) {
      throw new Error('Ticker to proxy contract mapping is required for ChainlinkFetcher');
    }

    this._provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this._chainId = config.chainId;
    this._timeout = config.timeout ?? 10000;
    this._retryAttempts = config.retryAttempts ?? 3;
    this._retryDelay = config.retryDelay ?? 1000;
    this._tickerToProxyMap = new Map(config.tickerToProxyMap); // Create a copy to avoid external mutations
    this._priceCache = new Map();
    this._cacheTTL = 60000; // 1 minute cache by default
    this._maxStaleTime = 3600; // 1 hour max staleness
    this._rateLimitDelay = 100; // 100ms between RPC calls
    this._lastRpcCallTime = 0;
  }

  public getName(): PriceSource {
    return PriceSource.CHAINLINK;
  }

  public isSupported(symbol: string): boolean {
    return this._tickerToProxyMap.has(symbol);
  }

  public setTickerMapping(ticker: string, proxyAddress: string): void {
    // Validate that the address is a valid Ethereum address
    if (!ethers.isAddress(proxyAddress)) {
      // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
      throw new Error(`Invalid proxy address: ${proxyAddress}`);
    }
    this._tickerToProxyMap.set(ticker, proxyAddress);
  }

  public getTickerMapping(ticker: string): string | undefined {
    return this._tickerToProxyMap.get(ticker);
  }

  public getAllMappings(): Map<string, string> {
    return new Map(this._tickerToProxyMap);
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
    // Clean up expired cache entry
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

  public async fetchPrice(symbol: string): Promise<PriceData> {
    // Check cache first
    const cached = this._getCachedPrice(symbol);
    if (cached !== null) {
      return cached;
    }

    const proxyAddress = this._tickerToProxyMap.get(symbol);
    if (proxyAddress === undefined) {
      throw new PriceFetchError(`No Chainlink proxy address configured for ${symbol}`, PriceSource.CHAINLINK, symbol);
    }

    let lastError: Error | undefined;
    for (let attempt = 0; attempt < this._retryAttempts; attempt++) {
      try {
        await this._enforceRateLimit();

        // Create contract instance
        const aggregator = new ethers.Contract(proxyAddress, AGGREGATOR_V3_ABI, this._provider);

        // Set up timeout promise
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('RPC call timeout')), this._timeout);
        });

        // Fetch data with timeout
        const [roundData, decimals] = (await Promise.race([
          Promise.all([
            aggregator.latestRoundData() as Promise<ChainlinkRoundData>,
            aggregator.decimals() as Promise<number>,
          ]),
          timeoutPromise,
        ])) as [ChainlinkRoundData, number];

        // Check if the price data is fresh enough
        const updatedAtSeconds = Number(roundData.updatedAt);
        const currentTime = Math.floor(Date.now() / 1000);
        const dataAge = currentTime - updatedAtSeconds;

        if (dataAge > this._maxStaleTime) {
          throw new Error(`Price data is stale (${dataAge} seconds old)`);
        }

        // Convert price from int256 with decimals to a float
        const price = Number(roundData.price) / Math.pow(10, decimals);

        if (price <= 0) {
          throw new Error(`Invalid price returned: ${price}`);
        }

        const priceData: PriceData = {
          symbol,
          price,
          timestamp: updatedAtSeconds * 1000, // Convert to milliseconds
          source: PriceSource.CHAINLINK,
          currency: 'USD' as const,
        };

        // Cache the result
        this._setCachedPrice(symbol, priceData);

        return priceData;
      } catch (error) {
        lastError = error as Error;
        if (attempt < this._retryAttempts - 1) {
          await this._delay(this._retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw new PriceFetchError(
      `Failed to fetch Chainlink price after ${this._retryAttempts} attempts`,
      PriceSource.CHAINLINK,
      symbol,
      lastError,
    );
  }

  public async fetchPrices(symbols: string[]): Promise<PriceData[]> {
    const results: PriceData[] = [];
    const errors: Array<{ symbol: string; error: Error }> = [];

    // Process symbols sequentially to respect rate limiting
    for (const symbol of symbols) {
      try {
        const priceData = await this.fetchPrice(symbol);
        results.push(priceData);
      } catch (error) {
        errors.push({ symbol, error: error as Error });
      }
    }

    if (errors.length > 0 && results.length === 0) {
      // All fetches failed
      const errorMessages = errors.map((e) => `${e.symbol}: ${e.error.message}`).join(', ');
      throw new PriceFetchError(
        `Failed to fetch any prices: ${errorMessages}`,
        PriceSource.CHAINLINK,
        symbols.join(','),
      );
    }

    return results;
  }

  private _delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Clear cache for a specific symbol or all symbols
  public clearCache(symbol?: string): void {
    if (symbol !== undefined) {
      this._priceCache.delete(symbol);
    } else {
      this._priceCache.clear();
    }
  }

  // Get current cache size
  public getCacheSize(): number {
    return this._priceCache.size;
  }

  // Set cache TTL (time-to-live) in milliseconds
  public setCacheTTL(ttl: number): void {
    if (ttl < 0) {
      throw new Error('Cache TTL must be non-negative');
    }
    (this as any)._cacheTTL = ttl;
  }

  // Set max stale time in seconds
  public setMaxStaleTime(seconds: number): void {
    if (seconds < 0) {
      throw new Error('Max stale time must be non-negative');
    }
    (this as any)._maxStaleTime = seconds;
  }

  // Set rate limit delay in milliseconds
  public setRateLimitDelay(ms: number): void {
    if (ms < 0) {
      throw new Error('Rate limit delay must be non-negative');
    }
    (this as any)._rateLimitDelay = ms;
  }

  // Validate that a proxy address is a valid Chainlink aggregator
  public async validateProxyAddress(proxyAddress: string): Promise<boolean> {
    try {
      if (!ethers.isAddress(proxyAddress)) {
        return false;
      }

      await this._enforceRateLimit();

      const aggregator = new ethers.Contract(proxyAddress, AGGREGATOR_V3_ABI, this._provider);

      // Try to call decimals() to verify it's a valid aggregator
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Validation timeout')), 5000);
      });

      await Promise.race([aggregator.decimals(), timeoutPromise]);

      return true;
    } catch {
      return false;
    }
  }

  // Get chain ID this fetcher is configured for
  public getChainId(): number {
    return this._chainId;
  }

  // Get provider instance (useful for testing or advanced usage)
  public getProvider(): ethers.JsonRpcProvider {
    return this._provider;
  }
}
