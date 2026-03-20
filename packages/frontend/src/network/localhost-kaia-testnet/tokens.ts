import mbtcIconUrl from '@/assets/token-icons/mbtc.svg';

import ContractMap__localhost_kaia_testnet from '@IHB1-Foundation/magni-deployment/data/hardhat-kaia-testnet/contract.json';

import { TokenMetadataType } from '../types';

export const TokenMap__localhost_kaia_testnet = {
  mBTC: {
    address: ContractMap__localhost_kaia_testnet.MagniBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'mBTC',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: mbtcIconUrl,
  },
  stKAIA: {
    address: ContractMap__localhost_kaia_testnet.MockstKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'stKAIA',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://assets.coingecko.com/coins/images/40001/standard/token_stkaia.png?1725117614',
  },
  wgcKAIA: {
    address: ContractMap__localhost_kaia_testnet.MockwgcKAIA.address as `0x${string}`,
    decimals: 18,
    symbol: 'wgcKAIA',
    mocked: true,
    displayPrecision: 6,
    minPrecision: 6,
    maxPrecision: 8,
    logoUrl: 'https://api.swapscanner.io/api/tokens/0x999999999939ba65abb254339eec0b2a0dac80e9/icon', // TODO: change icon
  },
} as const satisfies Record<string, TokenMetadataType>;
