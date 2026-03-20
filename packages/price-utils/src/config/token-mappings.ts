import { PriceSource, TokenMapping } from '../types';
import { coingeckoTokens } from './coingecko-tokens';
import { coinmarketcapTokens } from './coinmarketcap-tokens';
import { pythTokens } from './pyth-tokens';

// Combine all token mappings
export const allTokenMappings: TokenMapping[] = [...pythTokens, ...coinmarketcapTokens, ...coingeckoTokens];

// Create a map for quick lookup by symbol
export const tokenMappingsBySymbol = new Map<string, TokenMapping[]>();

allTokenMappings.forEach((mapping) => {
  const symbol = mapping.symbol;
  if (!tokenMappingsBySymbol.has(symbol)) {
    tokenMappingsBySymbol.set(symbol, []);
  }
  tokenMappingsBySymbol.get(symbol)!.push(mapping);
});

// Priority order for sources (can be customized)
export const sourcePriority: PriceSource[] = [
  PriceSource.PYTH, // Fastest, real-time
  PriceSource.COINMARKETCAP, // Good for high-volume tokens
  PriceSource.COINGECKO, // Good fallback, wide coverage
  PriceSource.CHAINLINK,
  PriceSource.ORAKL,
  PriceSource.CUSTOM,
];

// Get the best source for a token based on priority
export function getBestSourceForToken(symbol: string): PriceSource | undefined {
  const mappings = tokenMappingsBySymbol.get(symbol);

  if (mappings === undefined || mappings.length === 0) {
    return undefined;
  }

  // Find the highest priority source available for this token
  for (const source of sourcePriority) {
    const mapping = mappings.find((m) => m.source === source);
    if (mapping !== undefined) {
      return mapping.source;
    }
  }

  // Return the first available source if none match priority
  return mappings[0].source;
}

// Get token mapping for a specific source
export function getTokenMapping(symbol: string, source: PriceSource): TokenMapping | undefined {
  const mappings = tokenMappingsBySymbol.get(symbol);

  if (mappings === undefined) {
    return undefined;
  }

  return mappings.find((m) => m.source === source);
}

// Get all available sources for a token
export function getAvailableSourcesForToken(symbol: string): PriceSource[] {
  const mappings = tokenMappingsBySymbol.get(symbol);

  if (mappings === undefined) {
    return [];
  }

  return mappings.map((m) => m.source);
}

// Export individual mappings for direct access
export { chainlinkTokens } from './chainlink-tokens';
export { coingeckoTokens, coinmarketcapTokens, pythTokens };
