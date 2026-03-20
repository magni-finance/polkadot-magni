import btbtcIconUrl from '@/assets/token-icons/bfbtc.svg';
import coreIconUrl from '@/assets/token-icons/core.svg';
import mbtcIconUrl from '@/assets/token-icons/mbtc.svg';
import stcoreIconUrl from '@/assets/token-icons/stcore.svg';

import ContractMap__localhost from '@IHB1-Foundation/magni-deployment/data/hardhat/contract.json';

import { TokenMetadataType } from '../types';

export const TokenMap__localhost = {
  WETH: {
    address: ContractMap__localhost.MockWETH.address as `0x${string}`,
    decimals: 18,
    symbol: 'WETH',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 18,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/eth.svg',
  },
  DAI: {
    address: ContractMap__localhost.MockDAI.address as `0x${string}`,
    decimals: 18,
    symbol: 'DAI',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/dai.svg',
  },
  USDC: {
    address: ContractMap__localhost.MockUSDC.address as `0x${string}`,
    decimals: 6,
    symbol: 'USDC',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/usdc.svg',
  },
  BTC: {
    address: ContractMap__localhost.MockBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'BTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  },

  // MockLST
  LBTC: {
    address: ContractMap__localhost.MockLBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'LBTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://s2.coinmarketcap.com/static/img/coins/64x64/33652.png',
  },
  wstETH: {
    address: ContractMap__localhost.MockwstETH.address as `0x${string}`,
    decimals: 18,
    symbol: 'wstETH',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 18,
    logoUrl: 'https://raw.githubusercontent.com/lidofinance/logos/main/wstETH/wstETH.svg',
  },
  lstBTC: {
    address: ContractMap__localhost.MocklstBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'lstBTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  },
  bfBTC: {
    address: ContractMap__localhost.MockbfBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'bfBTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: btbtcIconUrl,
  },

  // ERC4626
  yfMockBTC: {
    address: ContractMap__localhost.MockERC4626Strategy__BTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'yfMockBTC',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  },
  yfMockWETH: {
    address: ContractMap__localhost.MockERC4626Strategy__WETH.address as `0x${string}`,
    decimals: 18,
    symbol: 'yfMockWETH',
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 18,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/eth.svg',
  },

  // mTokens
  mBTC: {
    address: ContractMap__localhost.MagniToken__mBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'mBTC',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: mbtcIconUrl,
  },
  mCORE: {
    address: ContractMap__localhost.MagniToken__mCORE.address as `0x${string}`,
    decimals: 18,
    symbol: 'mCORE',
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 18,
    logoUrl: mbtcIconUrl,
  },
  mKAIA: {
    address: ContractMap__localhost.MagniToken__mKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'mKAIA',
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 18,
    logoUrl: mbtcIconUrl,
  },
  // coredao
  stCORE: {
    address: ContractMap__localhost.MockstCORE.address as `0x${string}`,
    decimals: 18,
    symbol: 'stCORE',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: stcoreIconUrl,
  },
  WCORE: {
    address: ContractMap__localhost.MockWCORE.address as `0x${string}`,
    decimals: 18,
    symbol: 'WCORE',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: coreIconUrl,
  },

  // swapscanner
  stKAIA: {
    address: ContractMap__localhost.MockstKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'stKAIA',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://assets.coingecko.com/coins/images/40001/standard/token_stkaia.png?1725117614',
  },
  wgcKAIA: {
    address: ContractMap__localhost.MockwgcKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'wgcKAIA',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://api.swapscanner.io/api/tokens/0x999999999939ba65abb254339eec0b2a0dac80e9/icon', // TODO: change icon
  },
} as const satisfies Record<string, TokenMetadataType>;
