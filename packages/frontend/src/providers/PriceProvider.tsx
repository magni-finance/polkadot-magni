import { formatUnits, parseUnits } from 'viem';

import * as PriceUtils from '@IHB1-Foundation/magni-price-utils';
import { uniq } from 'lodash';
import React, { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';

////////////////////////////////////////////////////////////////////////
// Types
////////////////////////////////////////////////////////////////////////

export interface PriceContextValue {
  priceService: PriceUtils.PriceService;
  prices: Map<string, PriceUtils.PriceData>;
  loading: Map<string, boolean>;
  errors: Map<string, Error>;
  fetchPrice: (symbol: string) => Promise<PriceUtils.PriceData | undefined>;
  refreshPrice: (symbol: string) => Promise<void>;
}

export interface PriceProviderProps {
  coinGeckoApiKey?: string;
  coinMarketCapApiKey?: string;
  pythEndpoint?: string;
  enableCache?: boolean;
  cacheTTL?: number;
}

////////////////////////////////////////////////////////////////////////
// Context
////////////////////////////////////////////////////////////////////////

const PriceContext = createContext<PriceContextValue | undefined>(undefined);

////////////////////////////////////////////////////////////////////////
// Provider Component
////////////////////////////////////////////////////////////////////////

export function PriceProvider(parameters: React.PropsWithChildren<PriceProviderProps>) {
  const {
    children,
    coinGeckoApiKey,
    coinMarketCapApiKey,
    pythEndpoint,
    enableCache = true,
    cacheTTL = 60,
  } = parameters;

  // Initialize price service once
  const priceService = useMemo(() => {
    // Create service directly with config
    const config: PriceUtils.PriceServiceConfig = {
      defaultSource: PriceUtils.PriceSource.COINMARKETCAP,
      fallbackSources: [PriceUtils.PriceSource.COINGECKO, PriceUtils.PriceSource.PYTH],
      cacheEnabled: enableCache !== false,
      cacheTTL: cacheTTL || 60,
      fetchers: {
        coingecko: {
          timeout: 10000,
          retryAttempts: 3,
          retryDelay: 1000,
        },
        pyth: {
          endpoint: pythEndpoint,
          timeout: 10000,
          retryAttempts: 3,
          retryDelay: 1000,
        },
        orakl: {
          rpcUrl: 'https://public-en.node.kaia.io',
          chainId: 8217,
          tickerToProxyMap: new Map([['KAIA/USD', '0x9254cd72f207cc231a2307eac5e4bfa316eb0c2e']]),
        },
        custom: [
          {
            rpcUrl: 'https://public-en.node.kaia.io',
            definitions: [
              {
                symbol: 'stKAIA/KAIA',
                contractConfig: {
                  address: '0x42952B873ed6f7f0A7E4992E2a9818E3A9001995', // stKAIA
                  abi: ['function getRatioNativeTokenByStakingToken(uint256 amount) external view returns (uint256)'],
                  functionName: 'getRatioNativeTokenByStakingToken',
                  decimals: 18,
                  functionArgs: [parseUnits('1', 18)],
                },
                priceExtractor: (result: bigint) => Number(formatUnits(result, 18)),
              },
              {
                symbol: 'wgcKAIA/KAIA',
                contractConfig: {
                  address: '0xa9999999c3d05fb75ce7230e0d22f5625527d583', // wgcKAIA
                  abi: ['function getWGCKLAYByGCKLAY(uint256 gcklayAmount) external view returns (uint256)'],
                  functionName: 'getWGCKLAYByGCKLAY',
                  decimals: 18,
                  functionArgs: [parseUnits('1', 18)],
                },
                priceExtractor: (result: bigint) => Number(formatUnits(result, 18)),
              },
            ],
          },
        ],
      },
    };

    // Enable CoinMarketCap if API key provided
    if (coinMarketCapApiKey) {
      config.fetchers['coinmarketcap'] = {
        apiKey: coinMarketCapApiKey,
        timeout: 10000,
        retryAttempts: 3,
        retryDelay: 1000,
      };
    }

    return new PriceUtils.PriceService(config);
  }, [coinMarketCapApiKey, pythEndpoint, enableCache, cacheTTL]);

  // State for storing prices, loading states, and errors
  const [prices, setPrices] = useState<Map<string, PriceUtils.PriceData>>(new Map());
  const [loading, setLoading] = useState<Map<string, boolean>>(new Map());
  const [errors, setErrors] = useState<Map<string, Error>>(new Map());

  // Fetch price for a single symbol
  const fetchPrice = useCallback(
    async (symbol: string): Promise<PriceUtils.PriceData | undefined> => {
      try {
        // Set loading state
        setLoading((prev) => new Map(prev).set(symbol, true));
        setErrors((prev) => {
          const next = new Map(prev);
          next.delete(symbol);
          return next;
        });

        // Fetch price from service

        const priceData = await priceService.getPrice(symbol);

        // Update price state
        setPrices((prev) => new Map(prev).set(symbol, priceData));
        setLoading((prev) => new Map(prev).set(symbol, false));

        return priceData;
      } catch (error) {
        // Handle error
        const err = error instanceof Error ? error : new Error(String(error));
        setErrors((prev) => new Map(prev).set(symbol, err));
        setLoading((prev) => new Map(prev).set(symbol, false));
        console.error(`Failed to fetch price for ${symbol}:`, err);
        return undefined;
      }
    },
    [priceService],
  );

  // Refresh price for a symbol (force fetch, bypassing cache if needed)
  const refreshPrice = useCallback(
    async (symbol: string): Promise<void> => {
      await fetchPrice(symbol);
    },
    [fetchPrice],
  );

  const value = useMemo(
    () => ({
      priceService,
      prices,
      loading,
      errors,
      fetchPrice,
      refreshPrice,
    }),
    [priceService, prices, loading, errors, fetchPrice, refreshPrice],
  );

  return createElement(PriceContext.Provider, { value }, children);
}

////////////////////////////////////////////////////////////////////////
// Hook
////////////////////////////////////////////////////////////////////////

/**
 * Hook to get price data for a specific symbol
 * @param symbol - The token symbol to get price for (e.g., 'BTC', 'ETH')
 * @returns Object containing price data, loading state, and error if any
 */
export function usePrice(symbol: string) {
  const context = useContext(PriceContext);

  if (!context) {
    throw new Error('usePrice must be used within PriceProvider');
  }

  const { prices, loading, errors, fetchPrice, refreshPrice } = context;

  // Get current state for this symbol
  const price = prices.get(symbol);
  const isLoading = loading.get(symbol) ?? false;
  const error = errors.get(symbol);

  // Fetch price on mount and when symbol changes
  useEffect(() => {
    if (!price && !isLoading && !error) {
      fetchPrice(symbol);
    }
  }, [symbol, price, isLoading, error, fetchPrice]);

  return useMemo(
    () => ({
      price,
      loading: isLoading,
      error,
      refresh: () => refreshPrice(symbol),
    }),
    [price, isLoading, error, symbol, refreshPrice],
  );
}

interface PriceConvertOptions {
  ticker1: string;
  ticker2?: string;
  direction?: 'multiply' | 'divide';
}

function validatePriceConvertOptions(opts: PriceConvertOptions) {
  if (!opts.direction && !opts.ticker2) return;
  if (!opts.direction) throw new Error(`Direction is required for ${opts.ticker1}: 'multiply' | 'divide'`);
  if (!opts.ticker2) throw new Error(`Symbol2 is required for ${opts.ticker1}`);
}

// Price symbol alias mapping: maps wrapped/derivative tokens to their price feed symbols
interface PriceTickerDataType {
  targetSymbols: string[];
  opts: PriceConvertOptions;
}
const PriceTickerDataMap: Array<PriceTickerDataType> = [
  // stablecoins
  { opts: { ticker1: 'DAI/USD' }, targetSymbols: ['DAI'] },
  { opts: { ticker1: 'USDC/USD' }, targetSymbols: ['USDC'] },
  { opts: { ticker1: 'USDT/USD' }, targetSymbols: ['USDT'] },

  // ETH
  { opts: { ticker1: 'ETH/USD' }, targetSymbols: ['ETH', 'WETH', 'yfMockWETH'] },
  { opts: { ticker1: 'wstETH/USD' }, targetSymbols: ['wstETH'] },

  // BTBC
  {
    opts: { ticker1: 'BTC/USD' },
    targetSymbols: ['BTC', 'yfMockBTC', 'mBTC', 'lstBTC'],
  },
  {
    opts: { ticker1: 'LBTC/USD' },
    targetSymbols: ['LBTC'],
  },

  // CORE
  {
    opts: { ticker1: 'CORE/USD' },
    targetSymbols: ['CORE', 'WCORE', 'mCORE'],
  },
  {
    opts: { ticker1: 'stCORE/CORE', ticker2: 'CORE/USD', direction: 'multiply' },
    targetSymbols: ['stCORE'],
  },

  // KAIA
  {
    opts: { ticker1: 'KAIA/USD' },
    targetSymbols: ['KAIA', 'WKAIA', 'mKAIA'],
  },
  {
    opts: { ticker1: 'stKAIA/KAIA', ticker2: 'KAIA/USD', direction: 'multiply' },
    targetSymbols: ['stKAIA'],
  },
  {
    opts: { ticker1: 'wgcKAIA/KAIA', ticker2: 'KAIA/USD', direction: 'multiply' },
    targetSymbols: ['wgcKAIA'],
  },

  // DOT (Polkadot)
  {
    opts: { ticker1: 'DOT/USD' },
    targetSymbols: ['DOT', 'xcDOT', 'mDOT'],
  },
  {
    opts: { ticker1: 'DOT/USD' },
    targetSymbols: ['xcvDOT', 'xcLDOT'],
  },
  {
    opts: { ticker1: 'BTC/USD' },
    targetSymbols: ['xcBTC'],
  },
];
Object.entries(PriceTickerDataMap).forEach(([_, entry]) => {
  validatePriceConvertOptions(entry.opts);
});

function getPriceTickerData(symbol: string) {
  return PriceTickerDataMap.find((entry) => entry.targetSymbols.includes(symbol));
}

/**
 * Hook to get prices for multiple symbols
 * @param symbols - Array of token symbols to get prices for
 * @param options - Optional configuration for symbol mapping
 * @returns Object containing price map, loading states, and errors
 */
export function usePrices(symbols: string[], options?: { mapWrappedTokens?: boolean }) {
  const context = useContext(PriceContext);

  if (!context) {
    throw new Error('usePrices must be used within PriceProvider');
  }

  const { prices, loading, errors, fetchPrice } = context;
  const { mapWrappedTokens = true } = options || {};

  // Map wrapped tokens to their underlying assets for price fetching if needed
  const priceTickerDataList = useMemo(() => {
    const mapped: PriceTickerDataType[] = [];
    uniq(symbols).forEach((symbol) => {
      // Use the alias mapping if available, otherwise use the symbol as-is
      const ptd = getPriceTickerData(symbol);
      if (ptd) mapped.push(ptd);
    });
    return Array.from(mapped);
  }, [symbols]);

  // Fetch all missing prices on mount and when symbols change
  useEffect(() => {
    priceTickerDataList.forEach((ptd) => {
      const hasPrice1 = prices.has(ptd.opts.ticker1);
      const hasPrice2 = !ptd.opts.ticker2 ? true : prices.has(ptd.opts.ticker2);

      const isLoading1 = loading.get(ptd.opts.ticker1) ?? false;
      const isLoading2 = !ptd.opts.ticker2 ? false : (loading.get(ptd.opts.ticker2) ?? false);

      const hasError1 = errors.has(ptd.opts.ticker1);
      const hasError2 = !ptd.opts.ticker2 ? false : errors.has(ptd.opts.ticker2);

      if (!hasPrice1 && !isLoading1 && !hasError1) {
        fetchPrice(ptd.opts.ticker1);
      }

      if (typeof ptd.opts.ticker2 !== 'undefined' && !hasPrice2 && !isLoading2 && !hasError2) {
        fetchPrice(ptd.opts.ticker2);
      }
    });
  }, [priceTickerDataList, prices, loading, errors, fetchPrice]);

  // Build price map with original symbols mapped to fetched prices
  const symbolPrices = useMemo(() => {
    const result = new Map<string, number>();

    symbols.forEach((symbol) => {
      const ptd = getPriceTickerData(symbol);

      // skip if no price ticker data is found for the symbol
      if (!ptd) return;

      const price1 = prices.get(ptd.opts.ticker1);
      const price2 = !ptd.opts.ticker2 ? undefined : prices.get(ptd.opts.ticker2);

      // select price based on direction and availability
      const f = () => {
        if (!price1) return undefined;
        if (!ptd.opts.ticker2) return price1.price;
        if (!price2) return undefined;
        if (ptd.opts.direction === 'multiply') return price1.price * price2.price;
        if (ptd.opts.direction === 'divide') return price1.price / price2.price;
        return undefined;
      };

      const price = f();
      if (price !== undefined) {
        result.set(symbol, price);
      }
    });

    return result;
  }, [symbols, prices]);

  // Check if any symbol is loading
  const isAnyLoading = useMemo(() => {
    return priceTickerDataList.some(
      (ptd) => loading.get(ptd.opts.ticker1) || (ptd.opts.ticker2 ? loading.get(ptd.opts.ticker2) : false) || false,
    );
  }, [priceTickerDataList, loading]);

  // Collect errors for requested symbols
  const symbolErrors = useMemo(() => {
    const result = new Map<string, Error>();
    priceTickerDataList.forEach((ptd) => {
      const error = errors.get(ptd.opts.ticker1) || (ptd.opts.ticker2 ? errors.get(ptd.opts.ticker2) : undefined);
      if (error) {
        result.set(ptd.opts.ticker1, error);
      }
    });
    return result;
  }, [priceTickerDataList, errors]);

  return useMemo(
    () => ({
      prices: symbolPrices,
      loading: isAnyLoading,
      errors: symbolErrors,
    }),
    [symbolPrices, isAnyLoading, symbolErrors],
  );
}

/**
 * Hook to access the price service directly
 * @returns The PriceService instance
 */
export function usePriceService() {
  const context = useContext(PriceContext);

  if (!context) {
    throw new Error('usePriceService must be used within PriceProvider');
  }

  return context.priceService;
}
