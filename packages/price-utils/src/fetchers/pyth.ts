import { pythTokens } from '../config/pyth-tokens';
import { PriceData, PriceFetchError, PriceFetcher, PriceFetcherConfig, PriceSource } from '../types';

/* eslint-disable @typescript-eslint/naming-convention */
interface PythPriceData {
  id: string;
  price: {
    price: string;
    conf: string;
    expo: number;
    publish_time: number;
  };
  ema_price: {
    price: string;
    conf: string;
    expo: number;
    publish_time: number;
  };
}
/* eslint-enable @typescript-eslint/naming-convention */

export class PythFetcher implements PriceFetcher {
  private readonly _baseUrl: string;
  private readonly _timeout: number;
  private readonly _retryAttempts: number;
  private readonly _retryDelay: number;
  private readonly _supportedTokens: Set<string>;
  private readonly _priceFeedIds: Map<string, string>;

  constructor(
    config: PriceFetcherConfig = {},
    supportedTokens: string[] = [],
    priceFeedIds: Map<string, string> = new Map(),
  ) {
    this._baseUrl = config.endpoint ?? 'https://hermes.pyth.network/api';
    this._timeout = config.timeout ?? 10000;
    this._retryAttempts = config.retryAttempts ?? 3;
    this._retryDelay = config.retryDelay ?? 1000;
    this._supportedTokens = new Set(supportedTokens);
    this._priceFeedIds = priceFeedIds;

    // Initialize with default price feed IDs if not provided
    if (this._priceFeedIds.size === 0) {
      this._initializeDefaultPriceFeedIds();
    }
  }

  private _initializeDefaultPriceFeedIds(): void {
    pythTokens.forEach((token) => {
      if (token.pythPriceFeedId !== undefined) {
        this._priceFeedIds.set(token.symbol, token.pythPriceFeedId);
      }
    });
  }

  public getName(): PriceSource {
    return PriceSource.PYTH;
  }

  public isSupported(symbol: string): boolean {
    if (this._supportedTokens.size > 0) {
      return this._supportedTokens.has(symbol);
    }
    return this._priceFeedIds.has(symbol);
  }

  public async fetchPrice(symbol: string): Promise<PriceData> {
    const prices = await this.fetchPrices([symbol]);
    if (prices.length === 0) {
      throw new PriceFetchError(`No price data returned for ${symbol}`, PriceSource.PYTH, symbol);
    }
    return prices[0];
  }

  public async fetchPrices(symbols: string[]): Promise<PriceData[]> {
    const ids: string[] = [];
    const symbolToId = new Map<string, string>();

    for (const symbol of symbols) {
      const upperSymbol = symbol;
      const feedId = this._priceFeedIds.get(upperSymbol);
      if (feedId !== undefined) {
        ids.push(feedId);
        symbolToId.set(feedId, upperSymbol);
      }
    }

    if (ids.length === 0) {
      throw new PriceFetchError('No valid price feed IDs found for symbols', PriceSource.PYTH, symbols.join(','));
    }

    const idsParam = ids.map((id) => `ids[]=${id}`).join('&');
    const url = `${this._baseUrl}/latest_price_feeds?${idsParam}`;

    let lastError: Error | undefined;
    for (let attempt = 0; attempt < this._retryAttempts; attempt++) {
      try {
        const response = await this._fetchWithTimeout(url);
        const data: PythPriceData[] = await response.json();

        return data
          .map((priceData): PriceData | null => {
            const symbol = symbolToId.get(`0x${priceData.id}`);
            if (symbol === undefined) {
              return null;
            }

            // Convert price based on exponent
            const price = parseInt(priceData.price.price, 10) * Math.pow(10, priceData.price.expo);
            const confidence = parseInt(priceData.price.conf, 10) * Math.pow(10, priceData.price.expo);

            const result: PriceData = {
              symbol,
              price: Math.abs(price), // Prices should be positive
              timestamp: priceData.price.publish_time * 1000, // Convert to milliseconds
              source: PriceSource.PYTH,
              confidence: confidence / price, // Confidence as a ratio
              currency: 'USD' as const,
            };
            return result;
          })
          .filter((price): price is PriceData => price !== null);
      } catch (error) {
        lastError = error as Error;
        if (attempt < this._retryAttempts - 1) {
          await this._delay(this._retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw new PriceFetchError(
      `Failed to fetch prices after ${this._retryAttempts} attempts`,
      PriceSource.PYTH,
      symbols.join(','),
      lastError,
    );
  }

  private async _fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this._timeout);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private _delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public setPriceFeedId(symbol: string, feedId: string): void {
    this._priceFeedIds.set(symbol, feedId);
  }

  public getPriceFeedId(symbol: string): string | undefined {
    return this._priceFeedIds.get(symbol);
  }
}
