import { expect } from 'chai';

import { PriceService, PriceSource, createPriceService } from '../index';
import { PriceServiceConfig } from '../types';

describe('PriceService', () => {
  let priceService: PriceService;

  beforeEach(() => {
    const config: PriceServiceConfig = {
      defaultSource: PriceSource.COINGECKO,
      fallbackSources: [PriceSource.PYTH],
      cacheEnabled: true,
      cacheTTL: 60,
      fetchers: {
        [PriceSource.COINGECKO]: {
          timeout: 5000,
          retryAttempts: 2,
          retryDelay: 500,
        },
        [PriceSource.PYTH]: {
          timeout: 5000,
          retryAttempts: 2,
          retryDelay: 500,
        },
      },
    };
    priceService = new PriceService(config);
  });

  describe('getAvailableSources', () => {
    it('should return available sources for BTC', () => {
      const sources = priceService.getAvailableSources('BTC/USD');
      expect(sources).to.include(PriceSource.COINGECKO);
      expect(sources).to.include(PriceSource.PYTH);
      expect(sources.length).to.be.greaterThan(0);
    });

    it('should return available sources for ETH', () => {
      const sources = priceService.getAvailableSources('ETH/USD');
      expect(sources).to.include(PriceSource.COINGECKO);
      expect(sources).to.include(PriceSource.PYTH);
    });

    it('should handle case-sensitive symbols', () => {
      const sourcesUpper = priceService.getAvailableSources('BTC/USD');
      const sourcesLower = priceService.getAvailableSources('btc/usd');
      expect(sourcesLower.length).to.deep.equal(0);
    });
  });

  describe('isSupported', () => {
    it('should return true for supported tokens', () => {
      expect(priceService.isSupported('BTC/USD')).to.be.true;
      expect(priceService.isSupported('ETH/USD')).to.be.true;
      expect(priceService.isSupported('SOL/USD')).to.be.true;
    });

    it('should return false for unsupported tokens', () => {
      expect(priceService.isSupported('RANDOM_TOKEN_12345')).to.be.false;
    });

    it('should handle case-sensitive symbols', () => {
      expect(priceService.isSupported('btc')).to.be.false;
      expect(priceService.isSupported('Btc')).to.be.false;
      expect(priceService.isSupported('BTC/USD')).to.be.true;
    });
  });

  describe('getStats', () => {
    it('should return service statistics', () => {
      const stats = priceService.getStats();
      expect(stats).to.have.property('activeFetchers');
      expect(stats).to.have.property('cacheSize');
      expect(stats).to.have.property('supportedTokens');
      expect(stats.activeFetchers).to.be.an('array');
      expect(stats.cacheSize).to.be.a('number');
      expect(stats.supportedTokens).to.be.a('number');
    });
  });

  describe('clearCache', () => {
    it('should clear the cache', () => {
      priceService.clearCache();
      const stats = priceService.getStats();
      expect(stats.cacheSize).to.equal(0);
    });
  });

  describe('createPriceService', () => {
    it('should create a price service with default configuration', () => {
      const service = createPriceService({});
      expect(service).to.be.instanceOf(PriceService);
      const stats = service.getStats();
      expect(stats.activeFetchers).to.include(PriceSource.COINGECKO);
      expect(stats.activeFetchers).to.include(PriceSource.PYTH);
    });

    it('should create a price service with custom configuration', () => {
      const service = createPriceService({
        coinMarketCapApiKey: 'test-key',
        enableCache: false,
        cacheTTL: 120,
        defaultSource: PriceSource.PYTH,
      });
      expect(service).to.be.instanceOf(PriceService);
      const stats = service.getStats();
      expect(stats.activeFetchers).to.include(PriceSource.COINMARKETCAP);
    });
  });
});

// Integration tests (commented out - require actual API access)
describe.skip('PriceService Integration', () => {
  let priceService: PriceService;

  before(() => {
    priceService = createPriceService({
      enableCache: true,
      cacheTTL: 60,
    });
  });

  it('should fetch BTC price from CoinGecko', async function () {
    this.timeout(10000);
    const price = await priceService.getPrice('BTC/USD', PriceSource.COINGECKO);
    expect(price).to.have.property('symbol', 'BTC/USD');
    expect(price).to.have.property('price');
    expect(price).to.have.property('source', PriceSource.COINGECKO);
    expect(price).to.have.property('timestamp');
    expect(price.price).to.be.greaterThan(0);
  });

  it('should fetch multiple prices', async function () {
    this.timeout(15000);
    const symbols = ['BTC/USD', 'ETH/USD', 'SOL/USD'];
    const prices = await priceService.getPrices(symbols);
    expect(prices.size).to.equal(3);
    expect(prices.has('BTC/USD')).to.be.true;
    expect(prices.has('ETH/USD')).to.be.true;
    expect(prices.has('SOL/USD')).to.be.true;

    prices.forEach((price, symbol) => {
      expect(price.symbol).to.equal(symbol);
      expect(price.price).to.be.greaterThan(0);
    });
  });

  it('should use cache for repeated requests', async function () {
    this.timeout(10000);
    const start1 = Date.now();
    const price1 = await priceService.getPrice('BTC/USD');
    const time1 = Date.now() - start1;

    const start2 = Date.now();
    const price2 = await priceService.getPrice('BTC/USD');
    const time2 = Date.now() - start2;

    expect(price1.price).to.equal(price2.price);
    expect(price1.timestamp).to.equal(price2.timestamp);
    expect(time2).to.be.lessThan(time1 / 2); // Cached request should be much faster
  });
});
