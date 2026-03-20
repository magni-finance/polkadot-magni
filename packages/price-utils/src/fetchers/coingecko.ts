import { coingeckoTokens } from '../config/coingecko-tokens';
import { PriceData, PriceFetchError, PriceFetcher, PriceFetcherConfig, PriceSource } from '../types';

interface CoinGeckoResponse {
  [key: string]: {
    usd: number;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    usd_24h_change?: number;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    last_updated_at?: number;
  };
}

export class CoinGeckoFetcher implements PriceFetcher {
  private readonly _baseUrl: string;
  private readonly _timeout: number;
  private readonly _retryAttempts: number;
  private readonly _retryDelay: number;
  private readonly _supportedTokens: Set<string>;

  constructor(config: PriceFetcherConfig = {}, supportedTokens: string[] = []) {
    this._baseUrl = config.endpoint ?? 'https://api.coingecko.com/api/v3';
    this._timeout = config.timeout ?? 10000;
    this._retryAttempts = config.retryAttempts ?? 3;
    this._retryDelay = config.retryDelay ?? 1000;
    this._supportedTokens = new Set(supportedTokens);
  }

  public getName(): PriceSource {
    return PriceSource.COINGECKO;
  }

  public isSupported(symbol: string): boolean {
    if (this._supportedTokens.size === 0) {
      return true; // Support all if no specific list provided
    }
    return this._supportedTokens.has(symbol);
  }

  public async fetchPrice(symbol: string): Promise<PriceData> {
    const prices = await this.fetchPrices([symbol]);
    if (prices.length === 0) {
      throw new PriceFetchError(`No price data returned for ${symbol}`, PriceSource.COINGECKO, symbol);
    }
    return prices[0];
  }

  public async fetchPrices(symbols: string[]): Promise<PriceData[]> {
    const ids = symbols.map((s) => this._symbolToCoingeckoId(s)).join(',');
    const url = `${this._baseUrl}/simple/price?ids=${ids}&vs_currencies=usd&include_last_updated_at=true`;

    let lastError: Error | undefined;
    for (let attempt = 0; attempt < this._retryAttempts; attempt++) {
      try {
        const response = await this._fetchWithTimeout(url);
        const data: CoinGeckoResponse = await response.json();

        return symbols
          .map((symbol) => {
            const id = this._symbolToCoingeckoId(symbol);
            const priceInfo = data[id];

            // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions
            if (!priceInfo) {
              return null;
            }

            return {
              symbol,
              price: priceInfo.usd,
              timestamp: priceInfo.last_updated_at !== undefined ? priceInfo.last_updated_at * 1000 : Date.now(),
              source: PriceSource.COINGECKO,
              currency: 'USD' as const,
            };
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
      PriceSource.COINGECKO,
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

  private _symbolToCoingeckoId(symbol: string): string {
    const token = coingeckoTokens.find((t) => t.symbol === symbol);
    return token?.coingeckoId!;
  }
}
