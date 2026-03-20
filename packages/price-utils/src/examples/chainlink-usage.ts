import { chainlinkTokens, getChainlinkProxyAddress } from '../config/chainlink-tokens';
import { ChainlinkFetcher } from '../fetchers/chainlink';

/**
 * Example: Using ChainlinkFetcher with manual ticker-to-proxy mapping
 */
async function basicUsage() {
  // Create a ticker to proxy map manually
  const tickerToProxyMap = new Map<string, string>([
    ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
    ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
    ['USDC', '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6'],
    ['LINK', '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c'],
  ]);

  // Initialize the fetcher with RPC URL and mappings
  const fetcher = new ChainlinkFetcher({
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key', // Replace with your RPC URL
    chainId: 1, // Ethereum mainnet
    tickerToProxyMap,
    timeout: 10000,
    retryAttempts: 3,
  });

  try {
    // Fetch a single price
    const btcPrice = await fetcher.fetchPrice('BTC');
    console.log('BTC Price:', btcPrice);

    // Fetch multiple prices
    const prices = await fetcher.fetchPrices(['ETH', 'USDC', 'LINK']);
    console.log('Multiple Prices:', prices);
  } catch (error) {
    console.error('Error fetching prices:', error);
  }
}

/**
 * Example: Building ticker-to-proxy map from chainlink-tokens configuration
 */
async function usingConfigurationHelper() {
  const chainId = 1; // Ethereum mainnet

  // Build ticker to proxy map from configuration
  const tickerToProxyMap = new Map<string, string>();

  chainlinkTokens
    .filter((token): boolean => token.chainId === chainId && token.chainlinkProxyAddress !== undefined)
    .forEach((token) => {
      tickerToProxyMap.set(token.symbol, token.chainlinkProxyAddress!);
    });

  // Or use the helper function for specific tokens
  const btcProxy = getChainlinkProxyAddress('BTC', chainId);
  if (btcProxy !== undefined) {
    tickerToProxyMap.set('BTC', btcProxy);
  }

  const fetcher = new ChainlinkFetcher({
    rpcUrl: process.env.ETH_RPC_URL ?? 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
    chainId,
    tickerToProxyMap,
  });

  // Check supported tokens
  console.log('Is BTC supported?', fetcher.isSupported('BTC'));
  console.log('Is SOL supported?', fetcher.isSupported('SOL'));

  // Add new token mapping dynamically
  fetcher.setTickerMapping('AAVE', '0x547a514d5e3769680Ce22B2361c10Ea13619e8a9');

  try {
    const price = await fetcher.fetchPrice('AAVE');
    console.log('AAVE Price:', price);
  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Example: Advanced usage with caching and configuration
 */
async function advancedUsage() {
  const tickerToProxyMap = new Map<string, string>([
    ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
    ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
  ]);

  const fetcher = new ChainlinkFetcher({
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
    chainId: 1,
    tickerToProxyMap,
  });

  // Configure cache settings
  fetcher.setCacheTTL(30000); // 30 seconds cache
  fetcher.setMaxStaleTime(1800); // Accept data up to 30 minutes old
  fetcher.setRateLimitDelay(500); // 500ms between RPC calls

  try {
    // First call - fetches from blockchain
    console.log('First call (from blockchain):');
    const price1 = await fetcher.fetchPrice('BTC');
    console.log('BTC Price:', price1.price, 'Timestamp:', new Date(price1.timestamp));

    // Second call - returns from cache (within 30 seconds)
    console.log('\nSecond call (from cache):');
    const price2 = await fetcher.fetchPrice('BTC');
    console.log('BTC Price:', price2.price, 'Timestamp:', new Date(price2.timestamp));

    // Check cache size
    console.log('Cache size:', fetcher.getCacheSize());

    // Clear cache for specific symbol
    fetcher.clearCache('BTC');
    console.log('Cache size after clearing BTC:', fetcher.getCacheSize());

    // Clear entire cache
    fetcher.clearCache();
    console.log('Cache size after clearing all:', fetcher.getCacheSize());
  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Example: Multi-chain support
 */
async function multiChainUsage() {
  // Polygon configuration
  const polygonMap = new Map<string, string>([
    ['BTC', '0xc907E116054Ad103354f2D350FD2514433D57F6f'],
    ['ETH', '0xF9680D99D6C9589e2a93a78A04A279e509205945'],
    ['MATIC', '0xAB594600376Ec9fD91F8e885dADF0CE036862dE0'],
  ]);

  const polygonFetcher = new ChainlinkFetcher({
    rpcUrl: 'https://polygon-rpc.com', // Replace with actual Polygon RPC
    chainId: 137,
    tickerToProxyMap: polygonMap,
  });

  // BSC configuration
  const bscMap = new Map<string, string>([
    ['BTC', '0x264990fbd0A4796A3E3d8E37C4d5F87a3aCa5Ebf'],
    ['ETH', '0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e'],
    ['BNB', '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE'],
  ]);

  const bscFetcher = new ChainlinkFetcher({
    rpcUrl: 'https://bsc-dataseed.binance.org',
    chainId: 56,
    tickerToProxyMap: bscMap,
  });

  console.log('Polygon Chain ID:', polygonFetcher.getChainId());
  console.log('BSC Chain ID:', bscFetcher.getChainId());
}

/**
 * Example: Validating proxy addresses
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function validateProxyAddresses() {
  const fetcher = new ChainlinkFetcher({
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
    chainId: 1,
    tickerToProxyMap: new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]),
  });

  // Validate a known good address
  const isValid = await fetcher.validateProxyAddress('0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c');
  console.log('Is BTC proxy valid?', isValid);

  // Validate a bad address
  const isInvalid = await fetcher.validateProxyAddress('0x0000000000000000000000000000000000000000');
  console.log('Is zero address valid?', isInvalid);
}

// Run examples
if (require.main === module) {
  (async () => {
    console.log('=== Basic Usage ===');
    await basicUsage();

    console.log('\n=== Using Configuration Helper ===');
    await usingConfigurationHelper();

    console.log('\n=== Advanced Usage ===');
    await advancedUsage();

    console.log('\n=== Multi-chain Usage ===');
    void multiChainUsage();
  })().catch(console.error);
}
