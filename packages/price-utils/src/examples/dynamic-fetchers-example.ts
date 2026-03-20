/**
 * Example demonstrating dynamic fetcher support in PriceService
 *
 * Dynamic fetchers (Chainlink, Orakl, Custom) don't rely on static token mappings.
 * Instead, they determine symbol support based on their runtime configuration.
 */

import { PriceService, PriceSource } from '../index';
import { CustomContractFetcher } from '../fetchers/custom-contract';

async function dynamicFetchersExample() {
  // Create a PriceService with dynamic fetchers
  const service = new PriceService({
    fetchers: {
      // Chainlink fetcher with dynamically configured tokens
      [PriceSource.CHAINLINK]: {
        rpcUrl: 'https://ethereum.publicnode.com',
        chainId: 1,
        tickerToProxyMap: new Map([
          ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
          ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
        ]),
      },
      // Orakl fetcher with different tokens
      [PriceSource.ORAKL]: {
        rpcUrl: 'https://klaytn.publicnode.com',
        chainId: 8217,
        tickerToProxyMap: new Map([
          ['KLAY', '0x1234...'], // Example address
          ['USDT', '0x5678...'], // Example address
        ]),
      },
      // Custom fetcher for proprietary oracles
      [PriceSource.CUSTOM]: {
        rpcUrl: 'https://ethereum.publicnode.com',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'CUSTOM_TOKEN',
            '0xABCD...', // Your custom oracle address
            [
              {
                inputs: [],
                name: 'getPrice',
                outputs: [{ type: 'uint256', name: 'price' }],
                stateMutability: 'view',
                type: 'function',
              },
            ],
            'getPrice',
            18,
          ),
        ],
      },
    },
  });

  // Example 1: Check symbol support across all fetchers
  console.log('Symbol Support Check:');
  console.log('BTC supported:', service.isSupported('BTC')); // true (via Chainlink)
  console.log('ETH supported:', service.isSupported('ETH')); // true (via Chainlink)
  console.log('KLAY supported:', service.isSupported('KLAY')); // true (via Orakl)
  console.log('CUSTOM_TOKEN supported:', service.isSupported('CUSTOM_TOKEN')); // true (via Custom)
  console.log('UNKNOWN supported:', service.isSupported('UNKNOWN')); // false
  console.log();

  // Example 2: Get available sources for each symbol
  console.log('Available Sources:');
  console.log('BTC sources:', service.getAvailableSources('BTC'));
  console.log('KLAY sources:', service.getAvailableSources('KLAY'));
  console.log('CUSTOM_TOKEN sources:', service.getAvailableSources('CUSTOM_TOKEN'));
  console.log();

  // Example 3: Fetch prices (automatic source selection)
  try {
    // The service will automatically select the appropriate fetcher
    const btcPrice = await service.getPrice('BTC');
    console.log('BTC price (auto-selected source):', btcPrice);
  } catch (error) {
    console.log('BTC price fetch failed (expected without real RPC)');
  }

  // Example 4: Fetch with preferred source
  try {
    // You can also specify a preferred source
    const ethPrice = await service.getPrice('ETH', PriceSource.CHAINLINK);
    console.log('ETH price (forced Chainlink):', ethPrice);
  } catch (error) {
    console.log('ETH price fetch failed (expected without real RPC)');
  }

  // Example 5: Dynamic configuration updates
  const customFetcher = service.getCustomFetcher();
  if (customFetcher) {
    // Add a new token dynamically
    customFetcher.addDefinition({
      symbol: 'NEW_TOKEN',
      contractConfig: {
        address: '0xDEF0...',
        abi: [
          {
            inputs: [],
            name: 'latestAnswer',
            outputs: [{ type: 'int256', name: '' }],
            stateMutability: 'view',
            type: 'function',
          },
        ],
        functionName: 'latestAnswer',
        decimals: 8,
      },
      priceExtractor: (result: any) => {
        const rawValue = typeof result === 'bigint' ? result : BigInt(result);
        return Number(rawValue) / Math.pow(10, 8);
      },
    });

    console.log('After adding NEW_TOKEN:');
    console.log('NEW_TOKEN supported:', service.isSupported('NEW_TOKEN')); // true
    console.log('NEW_TOKEN sources:', service.getAvailableSources('NEW_TOKEN'));
  }
}

// Run the example
if (require.main === module) {
  dynamicFetchersExample().catch(console.error);
}

export { dynamicFetchersExample };