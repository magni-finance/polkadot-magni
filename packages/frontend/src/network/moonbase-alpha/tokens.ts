import dotIconUrl from '@/assets/token-icons/dot.svg';
import ldotIconUrl from '@/assets/token-icons/ldot.svg';
import mbtcIconUrl from '@/assets/token-icons/mbtc.svg';
import mdotIconUrl from '@/assets/token-icons/mdot.svg';
import vdotIconUrl from '@/assets/token-icons/vdot.svg';

import ContractMap__moonbase_alpha from '@IHB1-Foundation/magni-deployment/data/moonbase-alpha/contract.json';

import { TokenMetadataType } from '../types';

export const TokenMap__moonbase_alpha = {
  xcDOT: {
    address: ContractMap__moonbase_alpha.MockxcDOT.address as `0x${string}`,
    decimals: 18,
    symbol: 'xcDOT',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: dotIconUrl,
  },
  xcBTC: {
    address: ContractMap__moonbase_alpha.MockxcBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'xcBTC',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg',
  },
  xcvDOT: {
    address: ContractMap__moonbase_alpha.MockxcvDOT.address as `0x${string}`,
    decimals: 18,
    symbol: 'xcvDOT',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: vdotIconUrl,
  },
  xcLDOT: {
    address: ContractMap__moonbase_alpha.MockxcLDOT.address as `0x${string}`,
    decimals: 18,
    symbol: 'xcLDOT',
    mocked: true,
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: ldotIconUrl,
  },
  mDOT: {
    address: ContractMap__moonbase_alpha.MagniToken__mDOT.address as `0x${string}`,
    decimals: 18,
    symbol: 'mDOT',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: mdotIconUrl,
  },
  mBTC: {
    address: ContractMap__moonbase_alpha.MagniToken__mBTC.address as `0x${string}`,
    decimals: 8,
    symbol: 'mBTC',
    displayPrecision: 4,
    minPrecision: 4,
    maxPrecision: 8,
    logoUrl: mbtcIconUrl,
  },
} as const satisfies Record<string, TokenMetadataType>;
