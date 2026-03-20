import { ethers } from 'ethers';

import { expect } from 'chai';

import { CustomContractFetcher, CustomFetcherDefinition } from '../fetchers/custom-contract';
import { PriceSource } from '../types';

describe('CustomContractFetcher', () => {
  let fetcher: CustomContractFetcher;
  const mockRpcUrl = 'http://localhost:8545';

  beforeEach(() => {
    // Create a basic fetcher with one definition
    const basicDefinition = CustomContractFetcher.createSimpleOracleDefinition(
      'TEST',
      '0x1234567890123456789012345678901234567890',
      ['function latestAnswer() view returns (int256)'],
      'latestAnswer',
      8,
    );

    fetcher = new CustomContractFetcher({
      rpcUrl: mockRpcUrl,
      definitions: [basicDefinition],
      timeout: 5000,
      retryAttempts: 2,
      retryDelay: 100,
    });
  });

  describe('Constructor', () => {
    it('should throw error if no RPC URL provided', () => {
      expect(() => {
        new CustomContractFetcher({
          rpcUrl: '',
          definitions: [],
        });
      }).to.throw('RPC URL is required for CustomContractFetcher');
    });

    it('should throw error if no definitions provided', () => {
      expect(() => {
        new CustomContractFetcher({
          rpcUrl: mockRpcUrl,
          definitions: [],
        });
      }).to.throw('At least one definition is required for CustomContractFetcher');
    });

    it('should initialize with valid config', () => {
      expect(fetcher).to.exist;
      expect(fetcher.getName()).to.equal('custom');
      expect(fetcher.isSupported('TEST')).to.be.true;
    });
  });

  describe('Definition Management', () => {
    it('should add new definition', () => {
      const newDefinition = CustomContractFetcher.createSimpleOracleDefinition(
        'NEW',
        '0xABCDEF1234567890ABCDEF1234567890ABCDEF12',
        ['function getPrice() view returns (uint256)'],
        'getPrice',
        18,
      );

      fetcher.addDefinition(newDefinition);
      expect(fetcher.isSupported('NEW')).to.be.true;
    });

    it('should remove definition', () => {
      expect(fetcher.isSupported('TEST')).to.be.true;
      fetcher.removeDefinition('TEST');
      expect(fetcher.isSupported('TEST')).to.be.false;
    });

    it('should get all definitions', () => {
      const definitions = fetcher.getAllDefinitions();
      expect(definitions.size).to.equal(1);
      expect(definitions.has('TEST')).to.be.true;
    });

    it('should handle multiple definitions for different symbols', () => {
      const btcDefinition = CustomContractFetcher.createSimpleOracleDefinition(
        'BTC',
        '0x1111111111111111111111111111111111111111',
        ['function latestAnswer() view returns (int256)'],
        'latestAnswer',
        8,
      );

      const ethDefinition = CustomContractFetcher.createSimpleOracleDefinition(
        'ETH',
        '0x2222222222222222222222222222222222222222',
        ['function latestAnswer() view returns (int256)'],
        'latestAnswer',
        18,
      );

      fetcher.addDefinition(btcDefinition);
      fetcher.addDefinition(ethDefinition);

      expect(fetcher.isSupported('BTC')).to.be.true;
      expect(fetcher.isSupported('ETH')).to.be.true;
      expect(fetcher.isSupported('TEST')).to.be.true;

      const definitions = fetcher.getAllDefinitions();
      expect(definitions.size).to.equal(3);
    });
  });

  describe('Contract Caching', () => {
    it.skip('should cache contract instances', () => {
      let contractCreationCount = 0;

      const cachingDefinition: CustomFetcherDefinition = {
        symbol: 'CACHED',
        contractConfig: {
          address: '0x3333333333333333333333333333333333333333',
          abi: ['function getPrice() view returns (uint256)'],
          functionName: 'getPrice',
        },
        priceExtractor: (result) => Number(result) / 1e18,
      };

      fetcher.addDefinition(cachingDefinition);

      // Access internal method through any (for testing purposes)
      const fetcherAny = fetcher as any;

      // Get contract multiple times
      const contract1 = fetcherAny._getOrCreateContract(cachingDefinition);
      const contract2 = fetcherAny._getOrCreateContract(cachingDefinition);
      const contract3 = fetcherAny._getOrCreateContract(cachingDefinition);

      // Should only create once due to caching
      expect(contractCreationCount).to.equal(1);
      expect(contract1).to.equal(contract2);
      expect(contract2).to.equal(contract3);

      // Check cache size
      expect(fetcher.getContractCacheSize()).to.be.greaterThan(0);
    });

    it.skip('should create different contracts for different definitions', () => {
      const def1: CustomFetcherDefinition = {
        symbol: 'TOKEN1',
        contractConfig: {
          address: '0x4444444444444444444444444444444444444444',
          abi: ['function getPrice() view returns (uint256)'],
          functionName: 'getPrice',
        },
        priceExtractor: (result) => Number(result),
      };

      const def2: CustomFetcherDefinition = {
        symbol: 'TOKEN2',
        contractConfig: {
          address: '0x5555555555555555555555555555555555555555',
          abi: ['function getValue() view returns (uint256)'],
          functionName: 'getValue',
        },
        priceExtractor: (result) => Number(result),
      };

      fetcher.addDefinition(def1);
      fetcher.addDefinition(def2);

      const fetcherAny = fetcher as any;
      const contract1 = fetcherAny._getOrCreateContract(def1);
      const contract2 = fetcherAny._getOrCreateContract(def2);

      expect(contract1).to.not.equal(contract2);
      expect(fetcher.getContractCacheSize()).to.equal(2);
    });

    it.skip('should clear cached contract when definition is removed', () => {
      const definition = CustomContractFetcher.createSimpleOracleDefinition(
        'REMOVE_TEST',
        '0x6666666666666666666666666666666666666666',
        ['function latestAnswer() view returns (int256)'],
        'latestAnswer',
        8,
      );

      fetcher.addDefinition(definition);

      // Create contract (will be cached)
      const fetcherAny = fetcher as any;
      fetcherAny._getOrCreateContract(definition);

      const cacheeSizeBefore = fetcher.getContractCacheSize();

      // Remove definition
      fetcher.removeDefinition('REMOVE_TEST');

      // Cache size should decrease or stay same (depending on other cached contracts)
      const cacheSizeAfter = fetcher.getContractCacheSize();
      expect(cacheSizeAfter).to.be.at.most(cacheeSizeBefore);
      expect(fetcher.isSupported('REMOVE_TEST')).to.be.false;
    });
  });

  describe('Cache Management', () => {
    it('should clear price cache for specific symbol', () => {
      // This would need actual price fetching to test properly
      fetcher.clearCache('TEST');
      expect(fetcher.getCacheSize()).to.equal(0);
    });

    it('should clear entire price cache', () => {
      fetcher.clearCache();
      expect(fetcher.getCacheSize()).to.equal(0);
    });

    it('should set cache TTL', () => {
      fetcher.setCacheTTL(120000); // 2 minutes
      // The TTL is set internally, we can't directly test it without fetching prices
      expect(() => fetcher.setCacheTTL(-1)).to.throw('Cache TTL must be non-negative');
    });

    it('should set rate limit delay', () => {
      fetcher.setRateLimitDelay(200);
      expect(() => fetcher.setRateLimitDelay(-1)).to.throw('Rate limit delay must be non-negative');
    });
  });

  describe('Helper Method', () => {
    it('should create simple oracle definition correctly', () => {
      const definition = CustomContractFetcher.createSimpleOracleDefinition(
        'SIMPLE',
        '0x7777777777777777777777777777777777777777',
        ['function latestAnswer() view returns (int256)'],
        'latestAnswer',
        8,
      );

      expect(definition.symbol).to.equal('SIMPLE');
      expect(definition.contractConfig.address).to.equal('0x7777777777777777777777777777777777777777');
      expect(definition.contractConfig.functionName).to.equal('latestAnswer');
      expect(definition.contractConfig.decimals).to.equal(8);


      // Test the price extractor
      const bigIntResult = BigInt('5000000000000'); // 50000 with 8 decimals
      const price = definition.priceExtractor(bigIntResult);
      expect(price).to.equal(50000);

      // Test with regular number
      const numberResult = 5000000000000;
      const price2 = definition.priceExtractor(numberResult);
      expect(price2).to.equal(50000);
    });
  });

  describe('Provider Access', () => {
    it('should provide access to the provider', () => {
      const provider = fetcher.getProvider();
      expect(provider).to.exist;
      expect(provider).to.be.instanceof(ethers.JsonRpcProvider);
    });
  });
});

// Multiple fetcher tests
describe('CustomContractFetcher Multiple RPC Support', () => {
  it('should support multiple RPC endpoints', () => {
    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'ETH',
            '0x1111111111111111111111111111111111111111',
            ['function latestAnswer() view returns (int256)'],
            'latestAnswer',
            8,
          ),
        ],
        timeout: 5000,
        retryAttempts: 2,
        retryDelay: 100,
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'BTC',
            '0x2222222222222222222222222222222222222222',
            ['function latestAnswer() view returns (int256)'],
            'latestAnswer',
            8,
          ),
        ],
        timeout: 5000,
        retryAttempts: 2,
        retryDelay: 100,
      },
    ];

    const fetcher = new CustomContractFetcher(configs);

    expect(fetcher.getSubFetcherCount()).to.equal(2);
    expect(fetcher.isSupported('ETH')).to.be.true;
    expect(fetcher.isSupported('BTC')).to.be.true;
  });

  it('should route symbols to correct sub-fetchers', () => {
    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'TOKEN1',
            '0x3333333333333333333333333333333333333333',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
          CustomContractFetcher.createSimpleOracleDefinition(
            'TOKEN2',
            '0x4444444444444444444444444444444444444444',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
        ],
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'TOKEN3',
            '0x5555555555555555555555555555555555555555',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
        ],
      },
    ];

    const fetcher = new CustomContractFetcher(configs);

    // Get all definitions to verify routing
    const allDefinitions = fetcher.getAllDefinitions();
    expect(allDefinitions.size).to.equal(3);
    expect(allDefinitions.has('TOKEN1')).to.be.true;
    expect(allDefinitions.has('TOKEN2')).to.be.true;
    expect(allDefinitions.has('TOKEN3')).to.be.true;
  });

  it('should handle adding definitions to specific sub-fetchers', () => {
    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [],
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [],
      },
    ];

    const fetcher = new CustomContractFetcher(configs);
    expect(fetcher.getSubFetcherCount()).to.equal(2);

    // Add to first fetcher (index 0)
    const def1 = CustomContractFetcher.createSimpleOracleDefinition(
      'FETCHER1_TOKEN',
      '0x6666666666666666666666666666666666666666',
      ['function getPrice() view returns (uint256)'],
      'getPrice',
      18,
    );
    fetcher.addDefinition(def1, 0);

    // Add to second fetcher (index 1)
    const def2 = CustomContractFetcher.createSimpleOracleDefinition(
      'FETCHER2_TOKEN',
      '0x7777777777777777777777777777777777777777',
      ['function getPrice() view returns (uint256)'],
      'getPrice',
      18,
    );
    fetcher.addDefinition(def2, 1);

    expect(fetcher.isSupported('FETCHER1_TOKEN')).to.be.true;
    expect(fetcher.isSupported('FETCHER2_TOKEN')).to.be.true;
  });

  it('should aggregate cache sizes across all sub-fetchers', () => {
    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'TOKEN_A',
            '0x8888888888888888888888888888888888888888',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
        ],
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'TOKEN_B',
            '0x9999999999999999999999999999999999999999',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
        ],
      },
    ];

    const fetcher = new CustomContractFetcher(configs);

    // Access internal methods to create contracts (for testing)
    const fetcherAny = fetcher as any;
    const subFetcher1Any = fetcherAny._subFetchers[0] as any;
    const subFetcher2Any = fetcherAny._subFetchers[1] as any;

    // Create contracts in each sub-fetcher
    subFetcher1Any._getOrCreateContract(subFetcher1Any._definitions.get('TOKEN_A'));
    subFetcher2Any._getOrCreateContract(subFetcher2Any._definitions.get('TOKEN_B'));

    // Check aggregated cache size
    expect(fetcher.getContractCacheSize()).to.equal(2);
  });

  it('should throw error when adding to invalid fetcher index', () => {
    const config = {
      rpcUrl: 'http://localhost:8545',
      definitions: [
        CustomContractFetcher.createSimpleOracleDefinition(
          'DUMMY',
          '0x0000000000000000000000000000000000000000',
          ['function getPrice() view returns (uint256)'],
          'getPrice',
          18,
        ),
      ],
    };

    const fetcher = new CustomContractFetcher(config);

    const def = CustomContractFetcher.createSimpleOracleDefinition(
      'TEST',
      '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      ['function getPrice() view returns (uint256)'],
      'getPrice',
      18,
    );

    expect(() => fetcher.addDefinition(def, 5)).to.throw('Fetcher index 5 out of range');
  });

  it('should handle single config for backward compatibility', () => {
    const config = {
      rpcUrl: 'http://localhost:8545',
      definitions: [
        CustomContractFetcher.createSimpleOracleDefinition(
          'SINGLE',
          '0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
          ['function getPrice() view returns (uint256)'],
          'getPrice',
          18,
        ),
      ],
    };

    const fetcher = new CustomContractFetcher(config);

    expect(fetcher.getSubFetcherCount()).to.equal(1);
    expect(fetcher.isSupported('SINGLE')).to.be.true;
  });

  it('should get all providers', () => {
    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [],
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [],
      },
      {
        rpcUrl: 'http://localhost:8547',
        definitions: [],
      },
    ];

    const fetcher = new CustomContractFetcher(configs);
    const providers = fetcher.getProviders();

    expect(providers.length).to.equal(3);
    expect(providers[0]).to.be.instanceof(ethers.JsonRpcProvider);
    expect(providers[1]).to.be.instanceof(ethers.JsonRpcProvider);
    expect(providers[2]).to.be.instanceof(ethers.JsonRpcProvider);
  });

  it('should set cache TTL and rate limit for all sub-fetchers', () => {
    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [],
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [],
      },
    ];

    const fetcher = new CustomContractFetcher(configs);

    // These should apply to all sub-fetchers without throwing
    expect(() => fetcher.setCacheTTL(120000)).to.not.throw();
    expect(() => fetcher.setRateLimitDelay(500)).to.not.throw();

    // Test error cases
    expect(() => fetcher.setCacheTTL(-1)).to.throw('Cache TTL must be non-negative');
    expect(() => fetcher.setRateLimitDelay(-1)).to.throw('Rate limit delay must be non-negative');
  });

  it('should warn when symbol is overwritten', () => {
    // Capture console.warn
    const originalWarn = console.warn;
    let warnMessage = '';
    console.warn = (msg: string) => {
      warnMessage = msg;
    };

    const configs = [
      {
        rpcUrl: 'http://localhost:8545',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'DUPLICATE',
            '0xCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
        ],
      },
      {
        rpcUrl: 'http://localhost:8546',
        definitions: [
          CustomContractFetcher.createSimpleOracleDefinition(
            'DUPLICATE', // Same symbol, different fetcher
            '0xDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD',
            ['function getPrice() view returns (uint256)'],
            'getPrice',
            18,
          ),
        ],
      },
    ];

    const fetcher = new CustomContractFetcher(configs);

    // Restore console.warn
    console.warn = originalWarn;

    expect(warnMessage).to.include('Symbol DUPLICATE already registered');
    expect(fetcher.isSupported('DUPLICATE')).to.be.true;
  });
});

// Integration test with mock contract
describe('CustomContractFetcher Integration', () => {
  it('should handle complex custom price extraction', () => {
    const complexDefinition: CustomFetcherDefinition = {
      symbol: 'COMPLEX',
      contractConfig: {
        address: '0x8888888888888888888888888888888888888888',
        abi: ['function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 timestamp)'],
        functionName: 'getReserves',
      },
      priceExtractor: (result) => {
        // Extract price from Uniswap-like reserves
        const [reserve0, reserve1] = result;
        // Calculate price as reserve1 / reserve0
        return Number(reserve1) / Number(reserve0);
      },
    };

    const fetcher = new CustomContractFetcher({
      rpcUrl: 'http://localhost:8545',
      definitions: [complexDefinition],
    });

    expect(fetcher.isSupported('COMPLEX')).to.be.true;

    // Test the price extractor with mock data
    const mockReserves = [BigInt('1000000000000000000'), BigInt('2000000000'), BigInt(Date.now())];
    const price = complexDefinition.priceExtractor(mockReserves);
    expect(price).to.equal(Number(mockReserves[1]) / Number(mockReserves[0]));
  });

  it('should batch fetch multiple prices', async () => {
    const definitions = [
      CustomContractFetcher.createSimpleOracleDefinition(
        'TOKEN1',
        '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        ['function latestAnswer() view returns (int256)'],
        'latestAnswer',
        8,
      ),
      CustomContractFetcher.createSimpleOracleDefinition(
        'TOKEN2',
        '0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
        ['function latestAnswer() view returns (int256)'],
        'latestAnswer',
        18,
      ),
    ];

    const fetcher = new CustomContractFetcher({
      rpcUrl: 'http://localhost:8545',
      definitions,
    });

    expect(fetcher.isSupported('TOKEN1')).to.be.true;
    expect(fetcher.isSupported('TOKEN2')).to.be.true;

    // Note: Actual fetching would require a real or mocked RPC provider
    // This test verifies the structure is set up correctly
  });
});

// Tests for function parameter support
describe('CustomContractFetcher with Function Parameters', () => {
  it('should create definition with static function arguments', () => {
    const tokenAddress = '0x1234567890123456789012345678901234567890';
    const definition = CustomContractFetcher.createSimpleOracleDefinition(
      'TOKEN_WITH_ARGS',
      '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      ['function getPriceForToken(address) view returns (uint256)'],
      'getPriceForToken',
      18,
      [tokenAddress], // Function argument
    );

    expect(definition.symbol).to.equal('TOKEN_WITH_ARGS');
    expect(definition.contractConfig.functionArgs).to.deep.equal([tokenAddress]);
    expect(definition.contractConfig.functionName).to.equal('getPriceForToken');
  });

  it('should create definition with multiple function arguments', () => {
    const token0 = '0x1111111111111111111111111111111111111111';
    const token1 = '0x2222222222222222222222222222222222222222';

    const definition: CustomFetcherDefinition = {
      symbol: 'PAIR_PRICE',
      contractConfig: {
        address: '0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
        abi: ['function getPairPrice(address token0, address token1) view returns (uint256)'],
        functionName: 'getPairPrice',
        functionArgs: [token0, token1], // Multiple arguments
      },
      priceExtractor: (result) => {
        return Number(result) / 1e18;
      },
    };

    const fetcher = new CustomContractFetcher({
      rpcUrl: 'http://localhost:8545',
      definitions: [definition],
    });

    expect(fetcher.isSupported('PAIR_PRICE')).to.be.true;
    const allDefs = fetcher.getAllDefinitions();
    const pairDef = allDefs.get('PAIR_PRICE');
    expect(pairDef?.contractConfig.functionArgs).to.deep.equal([token0, token1]);
  });

  it('should create definition with dynamic argument generator', () => {
    const tokenAddress = '0x3333333333333333333333333333333333333333';

    const definition: CustomFetcherDefinition = {
      symbol: 'DYNAMIC_ARGS',
      contractConfig: {
        address: '0xCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
        abi: ['function getPriceAtTime(address token, uint256 timestamp) view returns (uint256)'],
        functionName: 'getPriceAtTime',
        // No static args
      },
      // Dynamic argument generator
      argGenerator: async () => {
        const currentTimestamp = Math.floor(Date.now() / 1000);
        return [tokenAddress, currentTimestamp];
      },
      priceExtractor: (result) => {
        return Number(result) / 1e18;
      },
    };

    expect(definition.argGenerator).to.exist;
    expect(definition.contractConfig.functionArgs).to.be.undefined;

    // Test the argument generator
    if (definition.argGenerator) {
      const argsPromise = definition.argGenerator();
      if (argsPromise instanceof Promise) {
        argsPromise.then((args: any[]) => {
          expect(args.length).to.equal(2);
          expect(args[0]).to.equal(tokenAddress);
          expect(typeof args[1]).to.equal('number');
        });
      }
    }
  });

  it('should handle definitions with no arguments', () => {
    const definition = CustomContractFetcher.createSimpleOracleDefinition(
      'NO_ARGS',
      '0xDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD',
      ['function latestAnswer() view returns (int256)'],
      'latestAnswer',
      8,
      // No arguments provided
    );

    expect(definition.contractConfig.functionArgs).to.be.undefined;
    expect(definition.argGenerator).to.be.undefined;
  });

  it('should support mixed definitions with and without arguments', () => {
    const tokenAddress = '0x4444444444444444444444444444444444444444';

    const definitions = [
      // Definition without arguments
      CustomContractFetcher.createSimpleOracleDefinition(
        'NO_ARGS_TOKEN',
        '0xEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE',
        ['function getPrice() view returns (uint256)'],
        'getPrice',
        18,
      ),
      // Definition with arguments
      CustomContractFetcher.createSimpleOracleDefinition(
        'WITH_ARGS_TOKEN',
        '0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
        ['function getPriceForToken(address) view returns (uint256)'],
        'getPriceForToken',
        18,
        [tokenAddress],
      ),
    ];

    const fetcher = new CustomContractFetcher({
      rpcUrl: 'http://localhost:8545',
      definitions,
    });

    const allDefs = fetcher.getAllDefinitions();

    const noArgsDef = allDefs.get('NO_ARGS_TOKEN');
    expect(noArgsDef?.contractConfig.functionArgs).to.be.undefined;

    const withArgsDef = allDefs.get('WITH_ARGS_TOKEN');
    expect(withArgsDef?.contractConfig.functionArgs).to.deep.equal([tokenAddress]);
  });

  it('should support complex argument types', () => {
    const complexArgs = [
      '0x5555555555555555555555555555555555555555', // address
      BigInt('1000000000000000000'), // uint256
      true, // bool
      '0x1234567890abcdef', // bytes
    ];

    const definition: CustomFetcherDefinition = {
      symbol: 'COMPLEX_ARGS',
      contractConfig: {
        address: '0x6666666666666666666666666666666666666666',
        abi: ['function complexFunction(address, uint256, bool, bytes) view returns (uint256)'],
        functionName: 'complexFunction',
        functionArgs: complexArgs,
      },
      priceExtractor: (result) => {
        return Number(result) / 1e18;
      },
    };

    const fetcher = new CustomContractFetcher({
      rpcUrl: 'http://localhost:8545',
      definitions: [definition],
    });

    const allDefs = fetcher.getAllDefinitions();
    const complexDef = allDefs.get('COMPLEX_ARGS');
    expect(complexDef?.contractConfig.functionArgs).to.deep.equal(complexArgs);
  });
});
