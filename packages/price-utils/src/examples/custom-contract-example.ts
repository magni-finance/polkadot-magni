// eslint-disable-next-line import/no-extraneous-dependencies
import { ethers } from 'ethers';

import { PriceService } from '../PriceService';
import { CustomContractFetcher, CustomFetcherDefinition } from '../fetchers/custom-contract';
import { PriceServiceConfig, PriceSource } from '../types';

// Example 1: Using Custom Contract Fetcher with simple oracle pattern
async function example1SimpleOracle() {
  console.log('\n=== Example 1: Simple Oracle Pattern ===\n');

  // Simple ABI for a price oracle contract
  const SIMPLE_ORACLE_ABI = [
    'function getPrice() external view returns (uint256)',
    'function decimals() external view returns (uint8)',
  ];

  // Create a custom fetcher definition using the helper method
  const btcPriceDefinition = CustomContractFetcher.createSimpleOracleDefinition(
    'BTC',
    '0x1234567890123456789012345678901234567890', // Your oracle contract address
    SIMPLE_ORACLE_ABI,
    'getPrice',
    8, // BTC typically uses 8 decimals
  );

  // Initialize the PriceService with custom fetcher
  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CUSTOM,
    cacheEnabled: true,
    cacheTTL: 60,
    fetchers: {
      [PriceSource.CUSTOM]: {
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/YOUR-API-KEY',
        definitions: [btcPriceDefinition],
        timeout: 10000,
        retryAttempts: 3,
        retryDelay: 1000,
      },
    },
  };

  const priceService = new PriceService(config);

  try {
    // Fetch BTC price from custom contract
    const btcPrice = await priceService.getPrice('BTC');
    console.log('BTC Price:', btcPrice);
  } catch (error) {
    console.error('Error fetching BTC price:', error);
  }
}

// Example 2: Advanced custom fetcher with complex contract interaction
async function example2ComplexContract() {
  console.log('\n=== Example 2: Complex Contract with Custom Logic ===\n');

  // Complex ABI for a custom DeFi protocol
  const COMPLEX_PROTOCOL_ABI = [
    'function getTokenPriceInUSD(address token) external view returns (uint256 price, uint256 timestamp)',
    'function getPoolValue() external view returns (uint256)',
    'function getTotalSupply() external view returns (uint256)',
  ];

  // Create custom definition with complex price extraction
  const ethPriceDefinition: CustomFetcherDefinition = {
    symbol: 'ETH',
    contractConfig: {
      address: '0xABCDEF1234567890ABCDEF1234567890ABCDEF12',
      abi: COMPLEX_PROTOCOL_ABI,
      functionName: 'getTokenPriceInUSD',
    },
    priceExtractor: (result) => {
      // Result is a tuple [price, timestamp]
      const [price, _timestamp] = result;
      // Convert from wei to USD (assuming 18 decimals)
      return Number(price) / 1e18;
    },
  };

  // LP Token price based on pool value / total supply
  // Note: For complex calculations involving multiple calls,
  // you would typically use a custom oracle contract that combines the values
  const lpTokenDefinition: CustomFetcherDefinition = {
    symbol: 'LP-TOKEN',
    contractConfig: {
      address: '0xDEFABC1234567890DEFABC1234567890DEFABC12',
      abi: COMPLEX_PROTOCOL_ABI,
      functionName: 'getPoolValue',
    },
    priceExtractor: (result) => {
      // Assume getPoolValue returns the price per LP token
      return Number(result) / 1e18;
    },
  };

  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CUSTOM,
    cacheEnabled: true,
    cacheTTL: 30,
    fetchers: {
      [PriceSource.CUSTOM]: {
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/YOUR-API-KEY',
        definitions: [ethPriceDefinition, lpTokenDefinition],
        timeout: 15000,
        retryAttempts: 3,
        retryDelay: 2000,
      },
    },
  };

  const priceService = new PriceService(config);

  try {
    // Fetch prices for multiple tokens
    const prices = await priceService.getPrices(['ETH', 'LP-TOKEN']);

    for (const [symbol, priceData] of prices) {
      console.log(`${symbol} Price: $${priceData.price.toFixed(2)}`);
      console.log(`  Source: ${priceData.source}`);
      console.log(`  Timestamp: ${new Date(priceData.timestamp).toISOString()}`);
    }
  } catch (error) {
    console.error('Error fetching prices:', error);
  }
}

// Example 3: Dynamically adding custom definitions
async function example3DynamicDefinitions() {
  console.log('\n=== Example 3: Dynamic Definition Registration ===\n');

  // Start with an empty custom fetcher
  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CUSTOM,
    cacheEnabled: true,
    cacheTTL: 60,
    fetchers: {
      [PriceSource.CUSTOM]: {
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/YOUR-API-KEY',
        definitions: [], // Start with no definitions
        timeout: 10000,
        retryAttempts: 3,
        retryDelay: 1000,
      },
    },
  };

  const priceService = new PriceService(config);

  // Dynamically add a custom token definition
  const CUSTOM_TOKEN_ABI = ['function latestAnswer() external view returns (int256)'];

  const customTokenDefinition: CustomFetcherDefinition = {
    symbol: 'CUSTOM',
    contractConfig: {
      address: '0x9999999999999999999999999999999999999999',
      abi: CUSTOM_TOKEN_ABI,
      functionName: 'latestAnswer',
      decimals: 18,
    },
    priceExtractor: (result) => {
      // Handle Chainlink-style price feeds (8 decimals for USD price)
      return Number(result) / 1e8;
    },
  };

  // Register the definition dynamically
  priceService.registerCustomContractDefinition(customTokenDefinition);

  try {
    // Now we can fetch the custom token price
    const customPrice = await priceService.getPrice('CUSTOM');
    console.log('CUSTOM Token Price:', customPrice);

    // Get the custom fetcher for advanced usage
    const customFetcher = priceService.getCustomFetcher();
    if (customFetcher !== undefined) {
      console.log('Contract cache size:', customFetcher.getContractCacheSize());
      console.log('Price cache size:', customFetcher.getCacheSize());

      // Get all registered definitions
      const definitions = customFetcher.getAllDefinitions();
      console.log('Registered symbols:', Array.from(definitions.keys()));
    }
  } catch (error) {
    console.error('Error with dynamic definitions:', error);
  }
}

// Example 4: Using custom fetcher with contract instance caching
async function example4ContractCaching() {
  console.log('\n=== Example 4: Contract Instance Caching ===\n');

  // Note: Contract instance caching is now automatic
  // The internal implementation caches contracts by address + function name
  const trackedDefinition: CustomFetcherDefinition = {
    symbol: 'TRACKED',
    contractConfig: {
      address: '0xEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE',
      abi: ['function getPrice() view returns (uint256)'],
      functionName: 'getPrice',
    },
    priceExtractor: (result) => {
      return Number(result) / 1e18;
    },
  };

  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CUSTOM,
    cacheEnabled: false, // Disable price cache to test contract caching
    fetchers: {
      [PriceSource.CUSTOM]: {
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/YOUR-API-KEY',
        definitions: [trackedDefinition],
      },
    },
  };

  const priceService = new PriceService(config);

  try {
    // First call - should create contract
    console.log('First call:');
    await priceService.getPrice('TRACKED');

    // Second call - should reuse cached contract
    console.log('Second call:');
    await priceService.getPrice('TRACKED');

    // Third call - should still reuse cached contract
    console.log('Third call:');
    await priceService.getPrice('TRACKED');

    console.log('\nContract instances are automatically cached by the library');
    console.log('Each unique address + function combination uses a single cached instance');
  } catch (error) {
    console.error('Error testing contract caching:', error);
  }
}

// Example 5: Multiple RPC endpoints for different chains
async function example5MultipleRPCs() {
  console.log('\n=== Example 5: Multiple RPC Endpoints ===\n');

  // Configuration for multiple chains with different RPC endpoints
  const ethereumDefinition = CustomContractFetcher.createSimpleOracleDefinition(
    'ETH',
    '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419', // Chainlink ETH/USD on mainnet
    ['function latestAnswer() external view returns (int256)'],
    'latestAnswer',
    8,
  );

  const polygonDefinition = CustomContractFetcher.createSimpleOracleDefinition(
    'MATIC',
    '0xAB594600376Ec9fD91F8e885dADF0CE036862dE0', // Chainlink MATIC/USD on Polygon
    ['function latestAnswer() external view returns (int256)'],
    'latestAnswer',
    8,
  );

  const arbitrumDefinition = CustomContractFetcher.createSimpleOracleDefinition(
    'ARB',
    '0xb2A824043730FE05F3DA2efaFa1CBbe83fa548D6', // Example Arbitrum oracle
    ['function latestAnswer() external view returns (int256)'],
    'latestAnswer',
    8,
  );

  // Configure with multiple RPC endpoints
  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CUSTOM,
    cacheEnabled: true,
    cacheTTL: 60,
    fetchers: {
      [PriceSource.CUSTOM]: [
        {
          rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/YOUR-ETH-API-KEY',
          definitions: [ethereumDefinition],
          timeout: 10000,
          retryAttempts: 3,
          retryDelay: 1000,
        },
        {
          rpcUrl: 'https://polygon-mainnet.g.alchemy.com/v2/YOUR-POLYGON-API-KEY',
          definitions: [polygonDefinition],
          timeout: 10000,
          retryAttempts: 3,
          retryDelay: 1000,
        },
        {
          rpcUrl: 'https://arbitrum-mainnet.g.alchemy.com/v2/YOUR-ARB-API-KEY',
          definitions: [arbitrumDefinition],
          timeout: 10000,
          retryAttempts: 3,
          retryDelay: 1000,
        },
      ] as any, // Cast to any to handle array type
    },
  };

  const priceService = new PriceService(config);

  try {
    // Fetch prices from different chains
    console.log('Fetching prices from multiple chains...\n');

    const prices = await priceService.getPrices(['ETH', 'MATIC', 'ARB']);

    for (const [symbol, priceData] of prices) {
      console.log(`${symbol} Price: $${priceData.price.toFixed(2)}`);
      console.log(`  Source: ${priceData.source}`);
      console.log(`  Timestamp: ${new Date(priceData.timestamp).toISOString()}\n`);
    }

    // Get statistics about the custom fetcher
    const customFetcher = priceService.getCustomFetcher();
    if (customFetcher !== undefined) {
      console.log('Custom Fetcher Statistics:');
      console.log(`  Number of RPC endpoints: ${customFetcher.getSubFetcherCount()}`);
      console.log(`  Total contract cache size: ${customFetcher.getContractCacheSize()}`);
      console.log(`  Total price cache size: ${customFetcher.getCacheSize()}`);

      // Show all registered symbols
      const allSymbols = Array.from(customFetcher.getAllDefinitions().keys());
      console.log(`  Registered symbols: ${allSymbols.join(', ')}`);
    }
  } catch (error) {
    console.error('Error fetching prices from multiple chains:', error);
  }
}

// Example 6: Using function parameters for specific token prices
async function example6FunctionParameters() {
  console.log('\n=== Example 6: Function Parameters ===\n');

  // Example ABI for a price oracle that requires token address as parameter
  const PARAMETERIZED_ORACLE_ABI = [
    'function getTokenPriceInUSD(address token) external view returns (uint256)',
    'function getPriceAtTime(address token, uint256 timestamp) external view returns (uint256)',
    'function getAveragePriceForPair(address token0, address token1) external view returns (uint256)',
  ];

  // Token addresses (example addresses)
  const WETH_ADDRESS = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
  const WBTC_ADDRESS = '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599';
  const USDC_ADDRESS = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';

  // Example 1: Static function arguments for specific token
  const wethPriceDefinition: CustomFetcherDefinition = {
    symbol: 'WETH',
    contractConfig: {
      address: '0x1234567890123456789012345678901234567890',
      abi: PARAMETERIZED_ORACLE_ABI,
      functionName: 'getTokenPriceInUSD',
      functionArgs: [WETH_ADDRESS], // Static argument: WETH address
    },
    priceExtractor: (result) => {
      return Number(result) / 1e18; // USD price with 18 decimals
    },
  };

  // Example 2: Dynamic argument generation for historical prices
  const historicalPriceDefinition: CustomFetcherDefinition = {
    symbol: 'WBTC-HISTORICAL',
    contractConfig: {
      address: '0x1234567890123456789012345678901234567890',
      abi: PARAMETERIZED_ORACLE_ABI,
      functionName: 'getPriceAtTime',
    },
    // Dynamic argument generator - gets price from 1 hour ago
    argGenerator: async () => {
      const oneHourAgo = Math.floor(Date.now() / 1000) - 3600;
      return [WBTC_ADDRESS, oneHourAgo];
    },
    priceExtractor: (result) => {
      return Number(result) / 1e8; // BTC uses 8 decimals
    },
  };

  // Example 3: Pair price calculation with multiple arguments
  const pairPriceDefinition: CustomFetcherDefinition = {
    symbol: 'WETH-USDC-AVG',
    contractConfig: {
      address: '0x1234567890123456789012345678901234567890',
      abi: PARAMETERIZED_ORACLE_ABI,
      functionName: 'getAveragePriceForPair',
      functionArgs: [WETH_ADDRESS, USDC_ADDRESS], // Two token addresses
    },
    priceExtractor: (result) => {
      return Number(result) / 1e18; // Average price
    },
  };

  // Example 4: Using the helper with function arguments
  const helperWithArgs = CustomContractFetcher.createSimpleOracleDefinition(
    'USDC',
    '0x1234567890123456789012345678901234567890',
    ['function getPriceForToken(address) view returns (uint256)'],
    'getPriceForToken',
    6, // USDC has 6 decimals
    [USDC_ADDRESS], // Function argument
  );

  const config: PriceServiceConfig = {
    defaultSource: PriceSource.CUSTOM,
    cacheEnabled: true,
    cacheTTL: 60,
    fetchers: {
      [PriceSource.CUSTOM]: {
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/YOUR-API-KEY',
        definitions: [wethPriceDefinition, historicalPriceDefinition, pairPriceDefinition, helperWithArgs],
        timeout: 10000,
        retryAttempts: 3,
        retryDelay: 1000,
      },
    },
  };

  const priceService = new PriceService(config);

  try {
    // Fetch all prices
    console.log('Fetching prices with function parameters...\n');

    const prices = await priceService.getPrices(['WETH', 'WBTC-HISTORICAL', 'WETH-USDC-AVG', 'USDC']);

    for (const [symbol, priceData] of prices) {
      console.log(`${symbol} Price: $${priceData.price.toFixed(2)}`);
      console.log(`  Source: ${priceData.source}`);
      console.log(`  Timestamp: ${new Date(priceData.timestamp).toISOString()}\n`);
    }

    // Demonstrate dynamic argument generation
    console.log('Dynamic Arguments Example:');
    console.log('  WBTC-HISTORICAL uses dynamic timestamp generation');
    console.log('  Each call will use current time minus 1 hour');
    console.log('  This enables historical price queries without hardcoding timestamps');
  } catch (error) {
    console.error('Error fetching prices with parameters:', error);
  }
}

// Main function to run all examples
async function main() {
  console.log('Custom Contract Fetcher Examples');
  console.log('=================================');

  // Uncomment the examples you want to run
  // await example1SimpleOracle();
  // await example2ComplexContract();
  // await example3DynamicDefinitions();
  // await example4ContractCaching();
  // await example5MultipleRPCs();
  // await example6FunctionParameters();

  console.log('\n=================================');
  console.log('Examples completed!');
}

// Run examples if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}

export {
  example1SimpleOracle,
  example2ComplexContract,
  example3DynamicDefinitions,
  example4ContractCaching,
  example5MultipleRPCs,
  example6FunctionParameters,
};
