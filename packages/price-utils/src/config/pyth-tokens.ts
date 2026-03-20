import { PriceSource, TokenMapping } from '../types';

export const pythTokens: TokenMapping[] = [
  // Pyth Network is best for real-time, on-chain price feeds
  // These are tokens with official Pyth price feeds
  {
    symbol: 'BTC/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
  },
  {
    symbol: 'LBTC/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x8f257aab6e7698bb92b15511915e593d6f8eae914452f781874754b03d0c612b',
  },
  {
    symbol: 'ETH/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
  },
  {
    symbol: 'wstETH/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x6df640f3b8963d8f8358f791f352b8364513f6ab1cca5ed3f1f7b5448980e784',
  },
  {
    symbol: 'SOL/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
  },
  {
    symbol: 'USDC/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
  },
  {
    symbol: 'USDT/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x2b89b9dc8fdf9f34709a5b106b472f0f39bb6ca9ce04b0fd7f2e971688e2e53b',
  },
  {
    symbol: 'BNB/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x2f95862b045670cd22bee3114c39763a4a08beeb663b145d283c31d7d1101c4f',
  },
  {
    symbol: 'AVAX/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x93da3352f9f1d105fdfe4971cfa80e9dd777bfc5d0f683ebb6e1294b92137bb7',
  },
  {
    symbol: 'MATIC/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x5de33a9112c2b700b8d30b8a3402c103578ccfa2765696471cc672bd5cf6ac52',
  },
  {
    symbol: 'LINK/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x8ac0c70fff57e9aefdf5edf44b51d62c2d433653cbb2cf5cc06bb115af04d221',
  },
  {
    symbol: 'DOT/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xca3eed9b267293f6595901c734c7525ce8ef49adafe8284606ceb307afa2ca5b',
  },
  {
    symbol: 'ADA/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x2a01deaec9e51a579277b34b122399984d0bbf57e2458a7e42fecd2829867a0d',
  },
  {
    symbol: 'ATOM/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xb00b60f88b03a6a625a8d1c048c3f66653edf217439983d037e7222c4e612819',
  },
  {
    symbol: 'XRP/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xec5d399846a9209f3fe5881d70aae9268c94339ff9817e8d18ff19fa05eea1c8',
  },
  {
    symbol: 'DOGE/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xdcef50dd0a4cd2dcc17e45df1676dcb336a11a61c69df7a0299b0150c672d25c',
  },
  {
    symbol: 'SHIB/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xf0d57deca57b3da2fe63a493f4c25925fdfd8edf834b20f93e1f84dbd1504d4a',
  },
  {
    symbol: 'DAI/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xb0948a5e5313200c632b51bb5ca32f6de0d36e9950a942d19751e833f70dabfd',
  },
  {
    symbol: 'LTC/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x6e3f3fa8253588df9326580180233eb791e03b443a3ba7a1d892e73874e19a54',
  },
  {
    symbol: 'UNI/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x78d185a741d07edb3412b09008b7c5cfb9bbbd7d568bf00ba737b456ba171501',
  },
  {
    symbol: 'BCH/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x3dd2b63686a450ec7290df3a1e0b583c0481f651351edfa7636f39aed55cf8a3',
  },
  {
    symbol: 'NEAR/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xc415de8d2eba7db216527dff4b60e8f3a5311c740dadb233e13e12547e226750',
  },
  {
    symbol: 'APT/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x03ae4db29ed4ae33d323568895aa00337e658e348b37509f5372ae51f0af00d5',
  },
  {
    symbol: 'ARB/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x3fa4252848f9f0a1480be62745a4629d9eb1322aebab8a791e344b3b9c1adcf5',
  },
  {
    symbol: 'OP/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x385f64d993f7b77d8182ed5003d97c60aa3361f3cecfe711544d2d59165e9bdf',
  },
  {
    symbol: 'FTM/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x5c6c0d2386e3352356c3ab84434fafb5ea067ac2678a38a338c4a69ddc4bdb0c',
  },
  {
    symbol: 'ALGO/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xfa17ceaf30d19ba51112fdcc750cc83454776f47fb0112e4af07f15f4bb1ebc0',
  },
  {
    symbol: 'AAVE/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x2b9ab1e972a281585084148ba1389800799bd4be63b957507db1349314e47445',
  },
  {
    symbol: 'CRV/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0xa19d04ac696c7a6616d291c7e5d1377cc8be437c327b75adb5dc1bad745fcae8',
  },
  {
    symbol: 'MKR/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x9375299e31c0deb9c6bc378e6329aab44cb48ec655552a70d4b9050346a30378',
  },
  {
    symbol: 'SNX/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x39d020f60982ed1e6e2a1b35c3f14d08c7c4f7dd3f994a02e6e273b3c4b48ea7',
  },
  {
    symbol: 'SUSHI/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x26e4f737fde0263a9eea10ae63ac36dcedab2ce6cd2875ab8ec4c4b9d37f7229',
  },
  {
    symbol: 'CORE/USD',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x9b4503710cc8c53f75c30e6e4fda1a7064680ef2e0ee97acd2e3a7c37b3c830c',
  },
  {
    symbol: 'stCORE/CORE',
    source: PriceSource.PYTH,
    pythPriceFeedId: '0x0b5e50acb36909077eda00cd56eb56797431273fec418559fa4654f5be7113ca',
  },
];
