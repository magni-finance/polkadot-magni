# @IHB1-Foundation/magni-price-utils

A comprehensive TypeScript library for fetching cryptocurrency USD prices from multiple data sources including CoinGecko, CoinMarketCap, and Pyth Network.

## Features

- 🔄 **Multiple Data Sources**: Support for CoinGecko, CoinMarketCap, and Pyth Network
- 🎯 **Smart Source Routing**: Automatically selects the best price source for each token
- 🔁 **Automatic Fallback**: Falls back to alternative sources if primary source fails
- 💾 **Built-in Caching**: Reduces API calls with configurable TTL cache
- 🔧 **Flexible Configuration**: Separate configuration files for each source
- 📊 **Batch Fetching**: Efficiently fetch prices for multiple tokens
- 🛡️ **Type Safety**: Full TypeScript support with comprehensive types
- ⚡ **Retry Logic**: Automatic retry with exponential backoff

## Installation

```bash
npm install @IHB1-Foundation/magni-price-utils
# or
yarn add @IHB1-Foundation/magni-price-utils
# or
pnpm add @IHB1-Foundation/magni-price-utils
```

## Quick Start

```typescript
import { createPriceService } from '@IHB1-Foundation/magni-price-utils';

// Create a price service with default configuration
const priceService = createPriceService({
  coinMarketCapApiKey: 'your-api-key', // Optional
  enableCache: true,
  cacheTTL: 60, // Cache for 60 seconds
});

// Fetch a single price
const btcPrice = await priceService.getPrice('BTC');
console.log(`Bitcoin price: $${btcPrice.price}`);

// Fetch multiple prices
const prices = await priceService.getPrices(['ETH', 'BNB', 'SOL']);
prices.forEach((priceData, symbol) => {
  console.log(`${symbol}: $${priceData.price}`);
});
```

## Advanced Usage

### Custom Configuration

```typescript
import { PriceService, PriceSource } from '@IHB1-Foundation/magni-price-utils';

const priceService = new PriceService({
  defaultSource: PriceSource.PYTH,
  fallbackSources: [PriceSource.COINGECKO, PriceSource.COINMARKETCAP],
  cacheEnabled: true,
  cacheTTL: 30,
  fetchers: {
    [PriceSource.COINGECKO]: {
      endpoint: 'https://api.coingecko.com/api/v3',
      timeout: 5000,
      retryAttempts: 3,
      retryDelay: 1000,
    },
    [PriceSource.COINMARKETCAP]: {
      apiKey: 'your-cmc-api-key',
      timeout: 5000,
      retryAttempts: 2,
      retryDelay: 500,
    },
    [PriceSource.PYTH]: {
      endpoint: 'https://hermes.pyth.network/api',
      timeout: 3000,
      retryAttempts: 3,
      retryDelay: 500,
    },
  },
});
```

### Using Specific Price Sources

```typescript
import { PriceSource } from '@IHB1-Foundation/magni-price-utils';

// Force using a specific source
const ethPrice = await priceService.getPrice('ETH', PriceSource.PYTH);

// Check available sources for a token
const sources = priceService.getAvailableSources('BTC');
console.log('Available sources for BTC:', sources);

// Check if a token is supported
if (priceService.isSupported('DOGE')) {
  const dogePrice = await priceService.getPrice('DOGE');
}
```

### Working with Price Data

```typescript
const priceData = await priceService.getPrice('SOL');

console.log({
  symbol: priceData.symbol, // 'SOL'
  price: priceData.price, // 123.45
  timestamp: priceData.timestamp, // Unix timestamp in ms
  source: priceData.source, // 'pyth' | 'coingecko' | 'coinmarketcap'
  confidence: priceData.confidence, // Optional confidence score (Pyth only)
  currency: priceData.currency, // 'USD'
});
```

### Error Handling

```typescript
import { PriceFetchError } from '@IHB1-Foundation/magni-price-utils';

try {
  const price = await priceService.getPrice('UNKNOWN_TOKEN');
} catch (error) {
  if (error instanceof PriceFetchError) {
    console.error(`Failed to fetch price for ${error.symbol} from ${error.source}`);
    console.error('Cause:', error.cause);
  }
}
```

### Cache Management

```typescript
// Clear the entire cache
priceService.clearCache();

// Get service statistics
const stats = priceService.getStats();
console.log({
  activeFetchers: stats.activeFetchers,
  cacheSize: stats.cacheSize,
  supportedTokens: stats.supportedTokens,
});
```

## Token Configuration

Token mappings are organized in separate configuration files for each source:

- `src/config/coingecko-tokens.ts` - Tokens configured for CoinGecko
- `src/config/coinmarketcap-tokens.ts` - Tokens configured for CoinMarketCap
- `src/config/pyth-tokens.ts` - Tokens configured for Pyth Network

### Adding New Tokens

To add support for a new token, add it to the appropriate configuration file:

```typescript
// src/config/coingecko-tokens.ts
export const coingeckoTokens: TokenMapping[] = [
  // ... existing tokens
  {
    symbol: 'NEW_TOKEN',
    source: PriceSource.COINGECKO,
    coingeckoId: 'new-token-id',
  },
];
```

### Token Mapping Structure

```typescript
interface TokenMapping {
  symbol: string; // Token symbol (e.g., 'BTC')
  source: PriceSource; // Price source
  sourceId?: string; // Source-specific ID
  chainId?: number; // Blockchain chain ID
  address?: string; // Token contract address
  pythPriceFeedId?: string; // Pyth price feed ID
  coingeckoId?: string; // CoinGecko token ID
  coinmarketcapId?: string; // CoinMarketCap token ID
}
```

## API Reference

### PriceService

#### `getPrice(symbol: string, preferredSource?: PriceSource): Promise<PriceData>`

Fetches the price for a single token.

#### `getPrices(symbols: string[], preferredSource?: PriceSource): Promise<Map<string, PriceData>>`

Fetches prices for multiple tokens efficiently.

#### `getAvailableSources(symbol: string): PriceSource[]`

Returns all available price sources for a token.

#### `isSupported(symbol: string): boolean`

Checks if a token is supported by any price source.

#### `clearCache(): void`

Clears all cached price data.

#### `getStats(): ServiceStats`

Returns statistics about the service.

### Helper Functions

#### `createPriceService(options): PriceService`

Factory function to create a pre-configured PriceService instance.

#### `getBestSourceForToken(symbol: string): PriceSource | undefined`

Returns the best price source for a token based on priority.

#### `getTokenMapping(symbol: string, source: PriceSource): TokenMapping | undefined`

Gets the token mapping for a specific source.

## Price Sources

### CoinGecko

- **Pros**: No API key required for basic usage, wide token coverage
- **Cons**: Rate limited without API key
- **Best for**: Development, low-volume applications

### CoinMarketCap

- **Pros**: Comprehensive data, high reliability
- **Cons**: Requires API key
- **Best for**: Production applications with high-volume tokens

### Pyth Network

- **Pros**: Real-time on-chain prices, high frequency updates
- **Cons**: Limited token coverage
- **Best for**: DeFi applications requiring real-time prices

## Development

```bash
# Install dependencies
pnpm install

# Build the package
pnpm run build

# Run tests with Mocha
pnpm run test

# Run tests in watch mode
pnpm run test:watch

# Run tests with coverage (using NYC)
pnpm run test:coverage

# Run in development mode
pnpm run dev

# Lint code
pnpm run lint
```

## License

MIT
