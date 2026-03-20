import ContractMap__moonbase_alpha from '@IHB1-Foundation/magni-deployment/data/moonbase-alpha/contract.json';

import { CauldronMetadataType } from '../types';
import { TokenMap__moonbase_alpha } from './tokens';

export const CauldronMap__moonbase_alpha = {
  SimpleCauldron__xcvDOT: {
    cauldronAddress: ContractMap__moonbase_alpha.SimpleCauldron__xcvDOT.address as `0x${string}`,
    collateralTokens: [TokenMap__moonbase_alpha.xcvDOT],
    debtTokens: [TokenMap__moonbase_alpha.mDOT],

    strategy: {
      type: 'Simple',
      protocol: 'Bifrost',
      name: 'xcvDOT Simple',
      riskLevel: 'Low',
      description: 'Hold xcvDOT (Bifrost liquid staking DOT via XCM) and borrow mDOT.',
    },

    cauldron: {
      name: 'xcvDOT Cauldron',
      description: 'This cauldron allows users to deposit xcvDOT and borrow mDOT through a Simple strategy.',
    },
  },

  SimpleCauldron__xcLDOT: {
    cauldronAddress: ContractMap__moonbase_alpha.SimpleCauldron__xcLDOT.address as `0x${string}`,
    collateralTokens: [TokenMap__moonbase_alpha.xcLDOT],
    debtTokens: [TokenMap__moonbase_alpha.mDOT],

    strategy: {
      type: 'Simple',
      protocol: 'Acala',
      name: 'xcLDOT Simple',
      riskLevel: 'Low',
      description: 'Hold xcLDOT (Acala liquid DOT via XCM) and borrow mDOT.',
    },

    cauldron: {
      name: 'xcLDOT Cauldron',
      description: 'This cauldron allows users to deposit xcLDOT and borrow mDOT through a Simple strategy.',
    },
  },
} as const satisfies Record<string, CauldronMetadataType>;
