import { PriceData, PriceFetchError, PriceFetcher, PriceFetcherConfig, PriceSource } from '../types';

interface CoinMarketCapQuote {
  USD: {
    price: number;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    percent_change_24h: number;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    last_updated: string;
  };
}

interface CoinMarketCapData {
  id: number;
  name: string;
  symbol: string;
  quote: CoinMarketCapQuote;
}

interface CoinMarketCapResponse {
  status: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    error_code: number;
    // eslint-disable-next-line @typescript-eslint/naming-convention
    error_message: string | null;
  };
  data: {
    [key: string]: CoinMarketCapData;
  };
}

export class CoinMarketCapFetcher implements PriceFetcher {
  private readonly _baseUrl: string;
  private readonly _apiKey: string;
  private readonly _timeout: number;
  private readonly _retryAttempts: number;
  private readonly _retryDelay: number;
  private readonly _supportedTokens: Set<string>;

  constructor(config: PriceFetcherConfig = {}, supportedTokens: string[] = []) {
    this._baseUrl = config.endpoint ?? 'https://pro-api.coinmarketcap.com/v1';
    this._apiKey = config.apiKey ?? '';
    this._timeout = config.timeout ?? 10000;
    this._retryAttempts = config.retryAttempts ?? 3;
    this._retryDelay = config.retryDelay ?? 1000;
    this._supportedTokens = new Set(supportedTokens);

    if (this._apiKey.length === 0) {
      console.warn('CoinMarketCap API key not provided. Requests will fail.');
    }
  }

  public getName(): PriceSource {
    return PriceSource.COINMARKETCAP;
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
      throw new PriceFetchError(`No price data returned for ${symbol}`, PriceSource.COINMARKETCAP, symbol);
    }
    return prices[0];
  }

  public async fetchPrices(symbols: string[]): Promise<PriceData[]> {
    const symbolsStr = symbols.join(',');
    const url = `${this._baseUrl}/cryptocurrency/quotes/latest?symbol=${symbolsStr}`;

    let lastError: Error | undefined;
    for (let attempt = 0; attempt < this._retryAttempts; attempt++) {
      try {
        const response = await this._fetchWithTimeout(url);
        const data: CoinMarketCapResponse = await response.json();

        if (data.status.error_code !== 0) {
          throw new Error(data.status.error_message ?? 'Unknown error');
        }

        return symbols
          .map((symbol) => {
            if (!(symbol in data.data)) {
              return null;
            }

            const tokenData = data.data[symbol];

            return {
              symbol,
              price: tokenData.quote.USD.price,
              timestamp: new Date(tokenData.quote.USD.last_updated).getTime(),
              source: PriceSource.COINMARKETCAP,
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
      PriceSource.COINMARKETCAP,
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
          'X-CMC_PRO_API_KEY': this._apiKey,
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
}
