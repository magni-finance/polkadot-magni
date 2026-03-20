# Chainlink Price Fetcher

The Chainlink Price Fetcher provides on-chain price data by directly querying Chainlink price feed aggregator contracts. This ensures accurate, decentralized price information directly from the blockchain.

## Features

- **Direct On-Chain Access**: Queries Chainlink price feeds directly via RPC
- **Multi-Chain Support**: Works with any EVM-compatible blockchain
- **Ticker-to-Proxy Mapping**: Flexible mapping system for ticker symbols to aggregator contracts
- **Built-in Caching**: Reduces RPC calls with configurable TTL cache
- **Rate Limiting**: Prevents RPC rate limit issues with configurable delays
- **Staleness Detection**: Validates that price data is fresh
- **Retry Logic**: Automatic retry with exponential backoff
- **Validation**: Built-in proxy address validation

## Installation

The Chainlink fetcher is included in the `@IHB1-Foundation/magni-price-utils` package:

```bash
npm install @IHB1-Foundation/magni-price-utils
# or
yarn add @IHB1-Foundation/magni-price-utils
# or
pnpm add @IHB1-Foundation/magni-price-utils
```

## Basic Usage

```typescript
import { ChainlinkFetcher } from '@IHB1-Foundation/magni-price-utils';

// Create ticker to proxy mapping
const tickerToProxyMap = new Map<string, string>([
  ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
  ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
]);

// Initialize fetcher
const fetcher = new ChainlinkFetcher({
  rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
  chainId: 1, // Ethereum mainnet
  tickerToProxyMap: tickerToProxyMap,
});

// Fetch price
const btcPrice = await fetcher.fetchPrice('BTC');
console.log(btcPrice);
// {
//   symbol: 'BTC',
//   price: 65432.10,
//   timestamp: 1700123456000,
//   source: 'chainlink',
//   currency: 'USD'
// }
```

## Configuration

### Required Parameters

- `rpcUrl` (string): RPC endpoint URL for blockchain access
- `chainId` (number): Chain ID of the target blockchain
- `tickerToProxyMap` (Map<string, string>): Mapping of ticker symbols to Chainlink aggregator proxy addresses

### Optional Parameters

- `timeout` (number): RPC call timeout in milliseconds (default: 10000)
- `retryAttempts` (number): Number of retry attempts (default: 3)
- `retryDelay` (number): Initial retry delay in milliseconds (default: 1000)

## Using Configuration Helpers

The package includes pre-configured Chainlink proxy addresses for popular tokens:

```typescript
import {
  ChainlinkFetcher,
  chainlinkTokens,
  getChainlinkProxyAddress,
  getChainlinkTokensByChain,
} from '@IHB1-Foundation/magni-price-utils';

// Build mapping from configuration
const chainId = 1; // Ethereum mainnet
const tickerToProxyMap = new Map();

// Option 1: Get all tokens for a chain
const ethereumTokens = getChainlinkTokensByChain(chainId);
ethereumTokens.forEach((token) => {
  if (token.chainlinkProxyAddress) {
    tickerToProxyMap.set(token.symbol, token.chainlinkProxyAddress);
  }
});

// Option 2: Get specific token proxy
const btcProxy = getChainlinkProxyAddress('BTC', chainId);
if (btcProxy) {
  tickerToProxyMap.set('BTC', btcProxy);
}

const fetcher = new ChainlinkFetcher({
  rpcUrl: process.env.ETH_RPC_URL,
  chainId,
  tickerToProxyMap,
});
```

## Advanced Features

### Dynamic Ticker Mapping

Add or modify ticker mappings at runtime:

```typescript
// Add new mapping
fetcher.setTickerMapping('LINK', '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c');

// Get current mapping
const linkProxy = fetcher.getTickerMapping('LINK');

// Get all mappings
const allMappings = fetcher.getAllMappings();

// Check if ticker is supported
const isSupported = fetcher.isSupported('LINK');
```

### Cache Management

Configure caching to reduce RPC calls:

```typescript
// Set cache TTL (time-to-live) in milliseconds
fetcher.setCacheTTL(30000); // 30 seconds

// Clear cache for specific symbol
fetcher.clearCache('BTC');

// Clear entire cache
fetcher.clearCache();

// Get current cache size
const cacheSize = fetcher.getCacheSize();
```

### Rate Limiting

Control RPC call frequency:

```typescript
// Set minimum delay between RPC calls (milliseconds)
fetcher.setRateLimitDelay(500); // 500ms between calls
```

### Staleness Control

Configure how old price data can be:

```typescript
// Set maximum acceptable age of price data (seconds)
fetcher.setMaxStaleTime(1800); // 30 minutes
```

### Proxy Address Validation

Verify that an address is a valid Chainlink aggregator:

```typescript
const isValid = await fetcher.validateProxyAddress('0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c');
console.log('Is valid aggregator:', isValid); // true
```

## Multi-Chain Support

The fetcher supports any EVM-compatible blockchain:

```typescript
// Ethereum
const ethFetcher = new ChainlinkFetcher({
  rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/key',
  chainId: 1,
  tickerToProxyMap: ethProxyMap,
});

// Polygon
const polygonFetcher = new ChainlinkFetcher({
  rpcUrl: 'https://polygon-rpc.com',
  chainId: 137,
  tickerToProxyMap: polygonProxyMap,
});

// BSC
const bscFetcher = new ChainlinkFetcher({
  rpcUrl: 'https://bsc-dataseed.binance.org',
  chainId: 56,
  tickerToProxyMap: bscProxyMap,
});
```

## Supported Networks and Tokens

The package includes pre-configured proxy addresses for:

### Networks

- Ethereum Mainnet (chainId: 1)
- BSC Mainnet (chainId: 56)
- Polygon (chainId: 137)
- Arbitrum One (chainId: 42161)
- Optimism (chainId: 10)
- Avalanche C-Chain (chainId: 43114)

### Common Tokens

- BTC, ETH, USDC, USDT, DAI
- LINK, AAVE, UNI, WBTC
- Network-specific tokens (BNB, MATIC, ARB, OP, AVAX)

See `src/config/chainlink-tokens.ts` for the complete list.

## Error Handling

The fetcher provides detailed error messages:

```typescript
try {
  const price = await fetcher.fetchPrice('BTC');
} catch (error) {
  if (error instanceof PriceFetchError) {
    console.error('Source:', error.source);
    console.error('Symbol:', error.symbol);
    console.error('Message:', error.message);
    console.error('Cause:', error.cause);
  }
}
```

## Common Error Scenarios

1. **No Proxy Configured**: Ticker symbol not in the mapping
2. **RPC Timeout**: Network issues or slow RPC
3. **Stale Data**: Price data older than max stale time
4. **Invalid Price**: Aggregator returned zero or negative price
5. **Rate Limit**: Too many RPC calls too quickly

## Best Practices

1. **Initialize mappings carefully**: Ensure proxy addresses are correct for your chain
2. **Use caching**: Enable caching to reduce RPC calls and costs
3. **Set appropriate timeouts**: Balance between reliability and speed
4. **Handle errors gracefully**: Implement fallback strategies
5. **Monitor staleness**: Set appropriate max stale time for your use case
6. **Validate new proxies**: Use `validateProxyAddress()` before adding new mappings

## Testing

The package includes comprehensive tests. To run:

```bash
npm test
```

For integration tests with a real RPC:

```bash
ETH_RPC_URL=your-rpc-url npm test
```

## Example: Complete Integration

```typescript
import { ChainlinkFetcher } from '@IHB1-Foundation/magni-price-utils';

async function setupChainlinkFetcher() {
  // Initialize with your ticker mappings
  const tickerToProxyMap = new Map([
    ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
    ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
  ]);

  const fetcher = new ChainlinkFetcher({
    rpcUrl: process.env.ETH_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/key',
    chainId: 1,
    tickerToProxyMap,
    timeout: 15000,
    retryAttempts: 3,
  });

  // Configure for production use
  fetcher.setCacheTTL(60000); // 1 minute cache
  fetcher.setMaxStaleTime(3600); // 1 hour max staleness
  fetcher.setRateLimitDelay(100); // 100ms between calls

  return fetcher;
}

// Use the fetcher
const fetcher = await setupChainlinkFetcher();
const prices = await fetcher.fetchPrices(['BTC', 'ETH']);
console.log('Current prices:', prices);
```

## License

MIT
