import btbtcIconUrl from '@/assets/token-icons/bfbtc.svg';
import coreIconUrl from '@/assets/token-icons/core.svg';
import mbtcIconUrl from '@/assets/token-icons/mbtc.svg';
import stcoreIconUrl from '@/assets/token-icons/stcore.svg';

import ContractMap__coredao_testnet from '@IHB1-Foundation/magni-deployment/data/coredao-testnet/contract.json';

import { TokenMetadataType } from '../types';

export const TokenMap__coredao_testnet = {
  // WETH: {
  //   address: ContractMap__coredao_testnet.MockWETH.address as `0x${string}`,
  //   decimals: 18,
  //   symbol: 'WETH',
  //   mocked: true,
  //   displayPrecision: 6,
  //   minPrecision: 6,
  //   maxPrecision: 18,
  //   logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/eth.svg',
  // },
  // DAI: {
  //   address: ContractMap__coredao_testnet.MockDAI.address as `0x${string}`,
  //   decimals: 18,
  //   symbol: 'DAI',
  //   mocked: true,
  //   displayPrecision: 6,
  //   minPrecision: 6,
  //   maxPrecision: 8,
  //   logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/dai.svg',
  // },
  // USDC: {
  //   address: ContractMap__coredao_testnet.MockUSDC.address as `0x${string}`,
  //   decimals: 6,
  //   symbol: 'USDC',
  //   mocked: true,
  //   displayPrecision: 6,
  //   minPrecision: 6,
  //   maxPrecision: 8,
  //   logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/usdc.svg',
  // },
  BTC: {
    address: ContractMap__coredao_testnet.MockBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'BTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  },

  // // MockLST
  // LBTC: {
  //   address: ContractMap__coredao_testnet.MockLBTC.address as `0x${string}`,
  //   decimals: 8,
  //   symbol: 'LBTC',
  //   mocked: true,
  //   displayPrecision: 4,
  //   minPrecision: 4,
  //   maxPrecision: 8,
  //   logoUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/33652.png',
  // },
  // wstETH: {
  //   address: ContractMap__coredao_testnet.MockwstETH.address as `0x${string}`,
  //   decimals: 18,
  //   symbol: 'wstETH',
  //   mocked: true,
  //   displayPrecision: 6,
  //   minPrecision: 6,
  //   maxPrecision: 18,
  //   logoUrl: 'https://raw.githubusercontent.com/lidofinance/logos/main/wstETH/wstETH.svg',
  // },
  lstBTC: {
    address: ContractMap__coredao_testnet.MocklstBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'lstBTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  },
  bfBTC: {
    address: ContractMap__coredao_testnet.MockbfBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'bfBTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: btbtcIconUrl,
  },

  mBTC: {
    address: ContractMap__coredao_testnet.MagniToken__mBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'mBTC',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: mbtcIconUrl,
  },

  stCORE: {
    address: ContractMap__coredao_testnet.MockstCORE.address as `0x${string}`,
    decimals: 18,
    symbol: 'stCORE',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: stcoreIconUrl,
  },
  WCORE: {
    address: ContractMap__coredao_testnet.MockWCORE.address as `0x${string}`,
    decimals: 18,
    symbol: 'WCORE',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: coreIconUrl,
  },
  mCORE: {
    address: ContractMap__coredao_testnet.MagniToken__mCORE.address as `0x${string}`,
    decimals: 18,
    symbol: 'mCORE',
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: mbtcIconUrl,
  },

  // // ERC4626
  // yfMockBTC: {
  //   address: ContractMap__coredao_testnet.MockERC4626Strategy__BTC.address as `0x${string}`,
  //   decimals: 8,
  //   symbol: 'yfMockBTC',
  //   displayPrecision: 4,
  //   minPrecision: 4,
  //   maxPrecision: 8,
  //   logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  // },
  // yfMockWETH: {
  //   address: ContractMap__coredao_testnet.MockERC4626Strategy__WETH.address as `0x${string}`,
  //   decimals: 18,
  //   symbol: 'yfMockWETH',
  //   displayPrecision: 6,
  //   minPrecision: 6,
  //   maxPrecision: 18,
  //   logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/eth.svg',
  // },
} as const satisfies Record<string, TokenMetadataType>;
