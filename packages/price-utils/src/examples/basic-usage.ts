#!/usr/bin/env ts-node
import { PriceSource, createPriceService } from '../';

async function main() {
  console.log('🚀 Price Utils Example\n');

  // Create a price service with default configuration
  const priceService = createPriceService({
    enableCache: true,
    cacheTTL: 60,
  });

  try {
    // Example 1: Fetch a single price
    console.log('1️⃣ Fetching BTC price...');
    const btcPrice = await priceService.getPrice('BTC');
    console.log(`Bitcoin: $${btcPrice.price.toFixed(2)}`);
    console.log(`Source: ${btcPrice.source}`);
    console.log(`Timestamp: ${new Date(btcPrice.timestamp).toISOString()}\n`);

    // Example 2: Fetch multiple prices
    console.log('2️⃣ Fetching multiple prices...');
    const symbols = ['ETH', 'SOL', 'BNB', 'MATIC'];
    const prices = await priceService.getPrices(symbols);

    prices.forEach((priceData, symbol) => {
      console.log(`${symbol}: $${priceData.price.toFixed(2)} (${priceData.source})`);
    });
    console.log();

    // Example 3: Check available sources
    console.log('3️⃣ Available sources for different tokens:');
    const tokens = ['BTC', 'ETH', 'UNI', 'AAVE'];
    tokens.forEach((token) => {
      // eslint-disable-next-line @typescript-eslint/no-shadow
      const sources = priceService.getAvailableSources(token);
      console.log(`${token}: ${sources.join(', ')}`);
    });
    console.log();

    // Example 4: Use specific source
    console.log('4️⃣ Fetching ETH price from specific sources:');
    const sources = [PriceSource.COINGECKO, PriceSource.PYTH];

    for (const source of sources) {
      try {
        const ethPrice = await priceService.getPrice('ETH', source);
        console.log(`ETH from ${source}: $${ethPrice.price.toFixed(2)}`);
      } catch (error: any) {
        console.log(`ETH from ${source}: Failed - ${error.message}`);
      }
    }
    console.log();

    // Example 5: Service statistics
    console.log('5️⃣ Service Statistics:');
    const stats = priceService.getStats();
    console.log(`Active Fetchers: ${stats.activeFetchers.join(', ')}`);
    console.log(`Cache Size: ${stats.cacheSize}`);
    console.log(`Supported Tokens: ${stats.supportedTokens}`);
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the example
main().catch(console.error);
