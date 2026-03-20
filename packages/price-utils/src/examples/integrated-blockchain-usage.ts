import { chainlinkTokens, getChainlinkProxyAddress } from '../config/chainlink-tokens';
import { PriceService, createPriceService } from '../index';
import { BlockchainFetcherConfig, PriceServiceConfig, PriceSource } from '../types';

/**
 * Example: Using PriceService with integrated blockchain fetchers (Chainlink and Orakl)
 */
async function integratedBlockchainExample() {
  // Build ticker-to-proxy mappings for Chainlink
  const chainlinkMap = new Map<string, string>();
  chainlinkTokens
    .filter((token) => token.chainId === 1) // Ethereum mainnet
    .forEach((token) => {
      if (token.chainlinkProxyAddress) {
        chainlinkMap.set(token.symbol, token.chainlinkProxyAddress);
      }
    });

  // Build ticker-to-proxy mappings for Orakl (example for Klaytn/Kaia)
  const oraklMap = new Map<string, string>([
    ['KAIA', '0x...'], // Replace with actual Orakl proxy addresses
    ['WKAIA', '0x...'],
    ['stKAIA', '0x...'],
  ]);

  // Create PriceService with all fetchers including blockchain oracles
  const priceService = createPriceService({
    // Traditional API fetchers
    coinGeckoApiKey: undefined, // Optional
    coinMarketCapApiKey: process.env.CMC_API_KEY,
    pythEndpoint: 'https://hermes.pyth.network/api',

    // Blockchain oracle fetchers
    chainlinkConfig: {
      rpcUrl: process.env.ETH_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
      chainId: 1,
      tickerToProxyMap: chainlinkMap,
    },
    oraklConfig: {
      rpcUrl: process.env.KAIA_RPC_URL || 'https://public-en-cypress.klaytn.net',
      chainId: 8217, // Kaia mainnet
      tickerToProxyMap: oraklMap,
    },

    // Cache configuration
    enableCache: true,
    cacheTTL: 60, // 60 seconds

    // Default source preference
    defaultSource: PriceSource.CHAINLINK,
  });

  try {
    // Fetch BTC price from the best available source
    const btcPrice = await priceService.getPrice('BTC');
    console.log('BTC Price (auto source):', btcPrice);

    // Fetch ETH price specifically from Chainlink
    const ethPriceChainlink = await priceService.getPrice('ETH', PriceSource.CHAINLINK);
    console.log('ETH Price (Chainlink):', ethPriceChainlink);

    // Fetch multiple prices
    const prices = await priceService.getPrices(['BTC', 'ETH', 'USDC']);
    console.log('Multiple prices:', prices);

    // Check available sources for a token
    const btcSources = priceService.getAvailableSources('BTC');
    console.log('Available sources for BTC:', btcSources);

    // Get service statistics
    const stats = priceService.getStats();
    console.log('Service stats:', stats);
  } catch (error) {
    console.error('Error fetching prices:', error);
  }
}

/**
 * Example: Direct configuration with blockchain fetchers
 */
async function directConfiguration() {
  // Direct configuration for more control
  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CHAINLINK,
    fallbackSources: [PriceSource.PYTH, PriceSource.COINGECKO],
    cacheEnabled: true,
    cacheTTL: 120, // 2 minutes
    fetchers: {
      [PriceSource.COINGECKO]: {
        timeout: 10000,
        retryAttempts: 3,
      },
      [PriceSource.PYTH]: {
        endpoint: 'https://hermes.pyth.network/api',
        timeout: 10000,
      },
      [PriceSource.CHAINLINK]: {
        rpcUrl: process.env.ETH_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([
          ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
          ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
          ['LINK', '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c'],
        ]),
        timeout: 15000,
        retryAttempts: 3,
      } as BlockchainFetcherConfig,
      [PriceSource.ORAKL]: {
        rpcUrl: process.env.KAIA_RPC_URL || 'https://public-en-cypress.klaytn.net',
        chainId: 8217,
        tickerToProxyMap: new Map([
          ['KAIA', '0x...'], // Replace with actual addresses
        ]),
        timeout: 10000,
        retryAttempts: 3,
      } as BlockchainFetcherConfig,
    },
  };

  const priceService = new PriceService(config);

  // Use the service
  const price = await priceService.getPrice('BTC');
  console.log('BTC Price:', price);
}

/**
 * Example: Multi-chain oracle support
 */
async function multiChainOracleExample() {
  // Configure for multiple blockchain networks
  const ethereumChainlink = new Map([
    ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
    ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
  ]);

  const polygonChainlink = new Map([
    ['BTC', '0xc907E116054Ad103354f2D350FD2514433D57F6f'],
    ['ETH', '0xF9680D99D6C9589e2a93a78A04A279e509205945'],
    ['MATIC', '0xAB594600376Ec9fD91F8e885dADF0CE036862dE0'],
  ]);

  // Create separate services for different chains
  const ethereumService = createPriceService({
    chainlinkConfig: {
      rpcUrl: process.env.ETH_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/key',
      chainId: 1,
      tickerToProxyMap: ethereumChainlink,
    },
    defaultSource: PriceSource.CHAINLINK,
  });

  const polygonService = createPriceService({
    chainlinkConfig: {
      rpcUrl: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
      chainId: 137,
      tickerToProxyMap: polygonChainlink,
    },
    defaultSource: PriceSource.CHAINLINK,
  });

  // Fetch prices from different chains
  const ethPriceOnEthereum = await ethereumService.getPrice('ETH');
  const ethPriceOnPolygon = await polygonService.getPrice('ETH');

  console.log('ETH on Ethereum:', ethPriceOnEthereum);
  console.log('ETH on Polygon:', ethPriceOnPolygon);
}

/**
 * Example: Fallback strategy with blockchain oracles
 */
async function fallbackStrategyExample() {
  const priceService = createPriceService({
    // Primary: Try blockchain oracles first
    defaultSource: PriceSource.CHAINLINK,

    // Fallback order when primary fails
    // This is handled internally by PriceService fallback logic

    chainlinkConfig: {
      rpcUrl: process.env.ETH_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/key',
      chainId: 1,
      tickerToProxyMap: new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]),
    },

    enableCache: true,
    cacheTTL: 30,
  });

  try {
    // Will try Chainlink first, then fall back to configured fallback sources
    const btcPrice = await priceService.getPrice('BTC');
    console.log('BTC Price (with fallback):', btcPrice);

    // For tokens not supported by Chainlink, will use other sources
    const solPrice = await priceService.getPrice('SOL');
    console.log('SOL Price (fallback to API):', solPrice);
  } catch (error) {
    console.error('All sources failed:', error);
  }
}

// Run examples
if (require.main === module) {
  (async () => {
    console.log('=== Integrated Blockchain Example ===');
    await integratedBlockchainExample();

    console.log('\n=== Direct Configuration ===');
    await directConfiguration();

    console.log('\n=== Multi-chain Oracle Example ===');
    await multiChainOracleExample();

    console.log('\n=== Fallback Strategy Example ===');
    await fallbackStrategyExample();
  })().catch(console.error);
}
