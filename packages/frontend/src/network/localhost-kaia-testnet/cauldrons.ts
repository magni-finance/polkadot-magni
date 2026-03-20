import ContractMap__localhost_kaia_testnet from '@IHB1-Foundation/magni-deployment/data/hardhat-kaia-testnet/contract.json';

import { CauldronMetadataType } from '../types';
import { TokenMap__localhost_kaia_testnet } from './tokens';

export const CauldronMap__localhost_kaia_testnet = {
  SimpleCauldron__stKAIA: {
    cauldronAddress: ContractMap__localhost_kaia_testnet.SimpleCauldron__stKAIA.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost_kaia_testnet.stKAIA],
    debtTokens: [TokenMap__localhost_kaia_testnet.mBTC],

    strategy: {
      type: 'Simple',
      protocol: 'Lair Finance',
      name: 'stKAIA Simple',
      riskLevel: 'Medium',
      description: 'Hold stKAIA and earn yield.',
    },

    cauldron: {
      name: 'stKAIA Cauldron',
      description: 'This cauldron allows users to deposit stKAIA and earn yield through a Simple strategy.',
    },
  },

  SimpleCauldron__wgcKAIA: {
    cauldronAddress: ContractMap__localhost_kaia_testnet.SimpleCauldron__wgcKAIA.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost_kaia_testnet.wgcKAIA],
    debtTokens: [TokenMap__localhost_kaia_testnet.mBTC],

    strategy: {
      type: 'Simple',
      protocol: 'Swapscanner',
      name: 'wgcKAIA Simple',
      riskLevel: 'Medium',
      description: 'Hold wgcKAIA and earn yield.',
    },

    cauldron: {
      name: 'wgcKAIA Cauldron',
      description: 'This cauldron allows users to deposit wgcKAIA and earn yield through a Simple strategy.',
    },
  },
} as const satisfies Record<string, CauldronMetadataType>;
