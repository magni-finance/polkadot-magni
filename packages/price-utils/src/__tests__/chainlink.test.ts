import { ethers } from 'ethers';

import { expect } from 'chai';

import { ChainlinkFetcher } from '../fetchers/chainlink';
import { PriceSource } from '../types';

describe('ChainlinkFetcher', () => {
  describe('Constructor', () => {
    it('should throw error if no RPC URL is provided', () => {
      expect(() => {
        new ChainlinkFetcher({
          chainId: 1,
          tickerToProxyMap: new Map([['BTC', '0x...']]),
        } as any);
      }).to.throw('RPC URL is required for ChainlinkFetcher');
    });

    it('should throw error if ticker to proxy map is empty', () => {
      expect(() => {
        new ChainlinkFetcher({
          rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
          chainId: 1,
          tickerToProxyMap: new Map(),
        });
      }).to.throw('Ticker to proxy contract mapping is required for ChainlinkFetcher');
    });

    it('should initialize with valid configuration', () => {
      const fetcher = new ChainlinkFetcher({
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([
          ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
          ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
        ]),
      });

      expect(fetcher.getName()).to.equal(PriceSource.CHAINLINK);
      expect(fetcher.getChainId()).to.equal(1);
      expect(fetcher.isSupported('BTC')).to.be.true;
      expect(fetcher.isSupported('ETH')).to.be.true;
      expect(fetcher.isSupported('SOL')).to.be.false;
    });
  });

  describe('Ticker Mapping Management', () => {
    let fetcher: ChainlinkFetcher;

    beforeEach(() => {
      fetcher = new ChainlinkFetcher({
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]),
      });
    });

    it('should get ticker mapping', () => {
      expect(fetcher.getTickerMapping('BTC')).to.equal('0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c');
      expect(fetcher.getTickerMapping('ETH')).to.be.undefined;
    });

    it('should set new ticker mapping with valid address', () => {
      fetcher.setTickerMapping('ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419');
      expect(fetcher.getTickerMapping('ETH')).to.equal('0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419');
      expect(fetcher.isSupported('ETH')).to.be.true;
    });

    it('should throw error when setting invalid address', () => {
      expect(() => {
        fetcher.setTickerMapping('ETH', 'invalid-address');
      }).to.throw('Invalid proxy address: invalid-address');
    });

    it('should return all mappings', () => {
      fetcher.setTickerMapping('ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419');
      const mappings = fetcher.getAllMappings();

      expect(mappings.size).to.equal(2);
      expect(mappings.get('BTC')).to.equal('0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c');
      expect(mappings.get('ETH')).to.equal('0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419');
    });

    it('should not affect original map when internal map is modified', () => {
      const originalMap = new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]);

      const fetcher = new ChainlinkFetcher({
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: originalMap,
      });

      fetcher.setTickerMapping('ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419');

      expect(originalMap.size).to.equal(1);
      expect(originalMap.has('ETH')).to.be.false;
    });
  });

  describe('Cache Management', () => {
    let fetcher: ChainlinkFetcher;

    beforeEach(() => {
      fetcher = new ChainlinkFetcher({
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([
          ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
          ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
        ]),
      });
    });

    it('should start with empty cache', () => {
      expect(fetcher.getCacheSize()).to.equal(0);
    });

    it('should clear specific symbol from cache', () => {
      // Note: In a real test, we would need to mock the RPC calls to populate the cache
      fetcher.clearCache('BTC');
      expect(fetcher.getCacheSize()).to.equal(0);
    });

    it('should clear entire cache', () => {
      fetcher.clearCache();
      expect(fetcher.getCacheSize()).to.equal(0);
    });

    it('should set cache TTL', () => {
      fetcher.setCacheTTL(120000); // 2 minutes
      // No error thrown
    });

    it('should throw error for negative cache TTL', () => {
      expect(() => {
        fetcher.setCacheTTL(-1);
      }).to.throw('Cache TTL must be non-negative');
    });
  });

  describe('Configuration Settings', () => {
    let fetcher: ChainlinkFetcher;

    beforeEach(() => {
      fetcher = new ChainlinkFetcher({
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]),
      });
    });

    it('should set max stale time', () => {
      fetcher.setMaxStaleTime(7200); // 2 hours
      // No error thrown
    });

    it('should throw error for negative max stale time', () => {
      expect(() => {
        fetcher.setMaxStaleTime(-1);
      }).to.throw('Max stale time must be non-negative');
    });

    it('should set rate limit delay', () => {
      fetcher.setRateLimitDelay(200); // 200ms
      // No error thrown
    });

    it('should throw error for negative rate limit delay', () => {
      expect(() => {
        fetcher.setRateLimitDelay(-1);
      }).to.throw('Rate limit delay must be non-negative');
    });
  });

  describe('Address Validation', () => {
    it('should validate ethereum addresses', () => {
      const fetcher = new ChainlinkFetcher({
        rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c']]),
      });

      // Valid address format
      expect(() => {
        fetcher.setTickerMapping('TEST', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419');
      }).to.not.throw();

      // Invalid address format
      expect(() => {
        fetcher.setTickerMapping('TEST', '0xInvalid');
      }).to.throw('Invalid proxy address');

      expect(() => {
        fetcher.setTickerMapping('TEST', 'not-an-address');
      }).to.throw('Invalid proxy address');
    });
  });

  // Integration tests would require a real RPC endpoint or mocked responses
  // Example structure for integration tests:
  describe.skip('Integration Tests (requires RPC)', () => {
    let fetcher: ChainlinkFetcher;

    before(() => {
      // This would require a real RPC endpoint
      fetcher = new ChainlinkFetcher({
        rpcUrl: process.env.ETH_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
        chainId: 1,
        tickerToProxyMap: new Map([
          ['BTC', '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'],
          ['ETH', '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'],
        ]),
      });
    });

    it('should fetch BTC price', async () => {
      const price = await fetcher.fetchPrice('BTC');
      expect(price).to.have.property('symbol', 'BTC');
      expect(price).to.have.property('price').that.is.a('number').and.is.greaterThan(0);
      expect(price).to.have.property('source', PriceSource.CHAINLINK);
      expect(price).to.have.property('currency', 'USD');
      expect(price).to.have.property('timestamp').that.is.a('number');
    });

    it('should fetch multiple prices', async () => {
      const prices = await fetcher.fetchPrices(['BTC', 'ETH']);
      expect(prices).to.have.lengthOf(2);

      const btcPrice = prices.find((p) => p.symbol === 'BTC');
      const ethPrice = prices.find((p) => p.symbol === 'ETH');

      expect(btcPrice).to.exist;
      expect(ethPrice).to.exist;
    });

    it('should use cache for repeated requests', async () => {
      const price1 = await fetcher.fetchPrice('BTC');
      const price2 = await fetcher.fetchPrice('BTC');

      // Prices should be identical (from cache)
      expect(price1.price).to.equal(price2.price);
      expect(price1.timestamp).to.equal(price2.timestamp);
    });

    it('should validate proxy address', async () => {
      const isValid = await fetcher.validateProxyAddress('0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c');
      expect(isValid).to.be.true;

      const isInvalid = await fetcher.validateProxyAddress('0x0000000000000000000000000000000000000000');
      expect(isInvalid).to.be.false;
    });
  });
});
