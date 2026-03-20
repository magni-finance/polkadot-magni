# PriceService Integration Guide

The PriceService now supports both traditional API-based price sources and blockchain oracle fetchers (Chainlink and Orakl) in a unified interface.

## Features

- **Unified Interface**: Single service to manage all price sources
- **Blockchain Oracles**: Direct integration with Chainlink and Orakl price feeds
- **Traditional APIs**: CoinGecko, CoinMarketCap, and Pyth Network support
- **Automatic Fallback**: Configurable fallback chain when primary source fails
- **Intelligent Caching**: Reduce API calls and RPC requests
- **Multi-Chain Support**: Different blockchain networks for oracle fetchers

## Quick Start

```typescript
import { createPriceService } from '@IHB1-Foundation/magni-price-utils';

// Create a service with all fetchers
const priceService = createPriceService({
  // API Fetchers
  coinGeckoApiKey: 'your-api-key', // Optional
  coinMarketCapApiKey: process.env.CMC_API_KEY,
  pythEndpoint: 'https://hermes.pyth.network/api',

  // Blockchain Oracle Fetchers
  chainlinkConfig: {
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
    chainId: 1,
    tickerToProxyMap: new Map([
      ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
      ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
    ]),
  },
  oraklConfig: {
    rpcUrl: 'https://public-en-cypress.klaytn.net',
    chainId: 8217,
    tickerToProxyMap: new Map([
      ['KAIA', '0x...'], // Your Orakl proxy addresses
    ]),
  },

  // Configuration
  enableCache: true,
  cacheTTL: 60, // seconds
  defaultSource: PriceSource.CHAINLINK,
});

// Fetch prices
const btcPrice = await priceService.getPrice('BTC');
```

## Configuration Options

### Blockchain Fetchers

Both Chainlink and Orakl fetchers require:

- `rpcUrl`: RPC endpoint for blockchain access
- `chainId`: Network chain ID
- `tickerToProxyMap`: Mapping of ticker symbols to oracle proxy contracts

```typescript
interface BlockchainFetcherConfig {
  rpcUrl: string;
  chainId: number;
  tickerToProxyMap: Map<string, string>;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}
```

### API Fetchers

Traditional API fetchers use standard configuration:

```typescript
interface PriceFetcherConfig {
  apiKey?: string;
  endpoint?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}
```

## Usage Patterns

### 1. Blockchain-First Strategy

Prioritize on-chain data for maximum decentralization:

```typescript
const priceService = createPriceService({
  defaultSource: PriceSource.CHAINLINK,
  chainlinkConfig: {
    rpcUrl: process.env.ETH_RPC_URL,
    chainId: 1,
    tickerToProxyMap: chainlinkMap,
  },
  // API sources as fallback
  enableCache: true,
});
```

### 2. API-First with Blockchain Validation

Use APIs for speed, blockchain for critical operations:

```typescript
const priceService = createPriceService({
  defaultSource: PriceSource.PYTH,
  pythEndpoint: 'https://hermes.pyth.network/api',

  // Blockchain for validation
  chainlinkConfig: {
    /* ... */
  },
});

// Quick price from API
const quickPrice = await priceService.getPrice('BTC');

// Validated price from blockchain
const validatedPrice = await priceService.getPrice('BTC', PriceSource.CHAINLINK);
```

### 3. Multi-Chain Oracle Support

Different blockchain networks for different tokens:

```typescript
// Ethereum Chainlink
const ethService = createPriceService({
  chainlinkConfig: {
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/key',
    chainId: 1,
    tickerToProxyMap: ethereumTokens,
  },
});

// Kaia/Klaytn Orakl
const kaiaService = createPriceService({
  oraklConfig: {
    rpcUrl: 'https://public-en-cypress.klaytn.net',
    chainId: 8217,
    tickerToProxyMap: kaiaTokens,
  },
});
```

### 4. Fallback Chain Configuration

Configure automatic fallback when primary source fails:

```typescript
const config: PriceServiceConfig = {
  defaultSource: PriceSource.CHAINLINK,
  fallbackSources: [
    PriceSource.PYTH, // Fast API fallback
    PriceSource.COINGECKO, // Wide coverage fallback
  ],
  fetchers: {
    [PriceSource.CHAINLINK]: chainlinkConfig,
    [PriceSource.PYTH]: pythConfig,
    [PriceSource.COINGECKO]: coingeckoConfig,
  },
};

const priceService = new PriceService(config);
```

## Advanced Usage

### Direct Configuration

For maximum control, configure the service directly:

```typescript
import { BlockchainFetcherConfig, PriceService, PriceServiceConfig } from '@IHB1-Foundation/magni-price-utils';

const config: PriceServiceConfig = {
  defaultSource: PriceSource.CHAINLINK,
  fallbackSources: [PriceSource.PYTH, PriceSource.COINGECKO],
  cacheEnabled: true,
  cacheTTL: 120,
  fetchers: {
    [PriceSource.CHAINLINK]: {
      rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/key',
      chainId: 1,
      tickerToProxyMap: new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]),
    } as BlockchainFetcherConfig,
    [PriceSource.ORAKL]: {
      rpcUrl: 'https://public-en-cypress.klaytn.net',
      chainId: 8217,
      tickerToProxyMap: new Map([['KAIA', '0x...']]),
    } as BlockchainFetcherConfig,
    // API fetchers...
  },
};

const priceService = new PriceService(config);
```

### Building Ticker Mappings

Use helper functions for Chainlink configuration:

```typescript
import { chainlinkTokens } from '@IHB1-Foundation/magni-price-utils';

// Build mappings from predefined tokens
const tickerToProxyMap = new Map();
chainlinkTokens
  .filter((token) => token.chainId === 1) // Ethereum
  .forEach((token) => {
    if (token.chainlinkProxyAddress) {
      tickerToProxyMap.set(token.symbol, token.chainlinkProxyAddress);
    }
  });
```

### Batch Operations

Fetch multiple prices efficiently:

```typescript
// Fetch multiple prices
const prices = await priceService.getPrices(['BTC', 'ETH', 'USDC']);

// Process results
prices.forEach((priceData, symbol) => {
  console.log(`${symbol}: $${priceData.price}`);
});
```

### Source Management

Query and manage available sources:

```typescript
// Check available sources for a token
const btcSources = priceService.getAvailableSources('BTC');
console.log('BTC available from:', btcSources);

// Check if token is supported
const isSupported = priceService.isSupported('SOL');
console.log('SOL supported:', isSupported);

// Get service statistics
const stats = priceService.getStats();
console.log('Active fetchers:', stats.activeFetchers);
console.log('Cache size:', stats.cacheSize);
```

## Best Practices

### 1. RPC Management

- Use reliable RPC providers (Alchemy, Infura, QuickNode)
- Implement rate limiting for RPC calls
- Consider RPC costs for high-frequency operations

### 2. Ticker Mapping Maintenance

- Verify oracle proxy addresses before use
- Keep mappings up to date
- Use official Chainlink/Orakl documentation for addresses

### 3. Error Handling

```typescript
try {
  const price = await priceService.getPrice('BTC');
} catch (error) {
  if (error instanceof PriceFetchError) {
    console.error(`Failed to fetch from ${error.source}: ${error.message}`);
    // Handle fallback or retry logic
  }
}
```

### 4. Caching Strategy

- Enable caching to reduce RPC/API calls
- Adjust TTL based on price volatility requirements
- Clear cache when switching between test/production

### 5. Multi-Chain Considerations

- Separate service instances for different chains
- Account for block time differences
- Consider chain-specific staleness thresholds

## Supported Networks

### Chainlink

- Ethereum (1)
- BSC (56)
- Polygon (137)
- Arbitrum (42161)
- Optimism (10)
- Avalanche (43114)

### Orakl

- Kaia/Klaytn Mainnet (8217)
- Kaia/Klaytn Testnet (1001)

## Migration Guide

### From Standalone Fetchers

Before:

```typescript
// Separate fetcher instances
const chainlinkFetcher = new ChainlinkFetcher(config);
const coingeckoFetcher = new CoinGeckoFetcher(config);

// Manual source selection
const price = await chainlinkFetcher.fetchPrice('BTC');
```

After:

```typescript
// Unified service
const priceService = createPriceService({
  chainlinkConfig: config,
  // Other fetchers...
});

// Automatic source selection with fallback
const price = await priceService.getPrice('BTC');
```

### Adding New Blockchain Oracles

The service is designed to be extensible:

1. Implement the `PriceFetcher` interface
2. Add new `PriceSource` enum value
3. Update `PriceService._initializeFetchers()`
4. Configure in `createPriceService()` helper

## Performance Considerations

### RPC Optimization

- Batch RPC calls when possible
- Use caching to reduce repeated calls
- Consider WebSocket connections for real-time data

### Memory Management

- Clear cache periodically for long-running services
- Monitor cache size with `getStats()`

### Rate Limiting

- Blockchain fetchers include built-in rate limiting
- Configure delays based on RPC provider limits

## Security

### RPC Security

- Never expose RPC API keys in client-side code
- Use environment variables for sensitive configuration
- Implement request signing if required

### Oracle Security

- Verify oracle proxy addresses from official sources
- Monitor for oracle price deviations
- Implement circuit breakers for anomalous prices

## Troubleshooting

### Common Issues

1. **RPC Connection Failed**

   - Verify RPC URL and API key
   - Check network connectivity
   - Ensure chain ID matches RPC network

2. **Oracle Price Stale**

   - Check oracle heartbeat on-chain
   - Verify max stale time configuration
   - Consider using fallback source

3. **Ticker Not Found**

   - Verify ticker symbol in mapping
   - Check proxy address is correct
   - Ensure oracle supports the token

4. **Rate Limit Exceeded**
   - Increase rate limit delay
   - Enable caching
   - Use batch operations

## Resources

- [Chainlink Price Feeds](https://docs.chain.link/data-feeds/price-feeds)
- [Orakl Network Docs](https://docs.orakl.network/)
- [Pyth Network](https://pyth.network/)
- [CoinGecko API](https://www.coingecko.com/api/documentation)

## License

MIT
