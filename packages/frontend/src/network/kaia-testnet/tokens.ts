import kaiaIconUrl from '@/assets/token-icons/kaia.svg';
import mbtcIconUrl from '@/assets/token-icons/mbtc.svg';

import ContractMap__kaia_testnet from '@IHB1-Foundation/magni-deployment/data/kaia-testnet/contract.json';

import { TokenMetadataType } from '../types';

export const TokenMap__kaia_testnet = {
  mKAIA: {
    address: ContractMap__kaia_testnet.MagniToken__mKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'mKAIA',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: mbtcIconUrl,
  },
  WKAIA: {
    address: ContractMap__kaia_testnet.MockWKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'WKAIA',
    mocked: true,
    displayPrecision: 18,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: kaiaIconUrl,
  },
  stKAIA: {
    address: ContractMap__kaia_testnet.MockstKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'stKAIA',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://assets.coingecko.com/coins/images/40001/standard/token_stkaia.png?1725117614',
  },
  wgcKAIA: {
    address: ContractMap__kaia_testnet.MockwgcKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'wgcKAIA',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://api.swapscanner.io/api/tokens/0x999999999939ba65abb254339eec0b2a0dac80e9/icon', // TODO: change icon
  },
} as const satisfies Record<string, TokenMetadataType>;
