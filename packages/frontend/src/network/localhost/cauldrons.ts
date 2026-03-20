import ContractMap__localhost from '@IHB1-Foundation/magni-deployment/data/hardhat/contract.json';

import { CauldronMetadataType } from '../types';
import { TokenMap__localhost } from './tokens';

export const CauldronMap__localhost = {
  ERC4626Cauldron__BTC: {
    cauldronAddress: ContractMap__localhost.ERC4626Cauldron__BTC.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.BTC],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'ERC4626',
      protocol: 'Magni Finance',
      name: 'BTC ERC4626',
      riskLevel: 'Medium',
      description: 'A test ERC4626 vault for BTC.',
    },

    cauldron: {
      name: 'BTC ERC4626 Cauldron',
      description: 'This cauldron allows users to deposit BTC and earn yield through an ERC4626 strategy.',
    },
  },

  ERC4626Cauldron__WETH: {
    cauldronAddress: ContractMap__localhost.ERC4626Cauldron__WETH.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.WETH],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'ERC4626',
      protocol: 'Magni Finance',
      name: 'WETH ERC4626',
      riskLevel: 'Medium',
      description: 'A test ERC4626 vault for WETH.',
    },

    cauldron: {
      name: 'WETH ERC4626 Cauldron',
      description: 'This cauldron allows users to deposit WETH and earn yield through an ERC4626 strategy.',
    },
  },

  SmartChefCauldron__BTC_USDC: {
    cauldronAddress: ContractMap__localhost.SmartChefCauldron__BTC_USDC.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.BTC],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'SmartChef',
      protocol: 'Magni Finance',
      name: 'BTC-USDC SmartChef',
      riskLevel: 'Medium',
      description: 'A SmartChef strategy that allows users to deposit BTC and USDC to earn yield.',
    },

    cauldron: {
      name: 'BTC-USDC SmartChef Cauldron',
      description: 'This cauldron allows users to deposit BTC and USDC and earn yield through a SmartChef strategy.',
    },
  },

  SmartChefCauldron__BTC_WETH: {
    cauldronAddress: ContractMap__localhost.SmartChefCauldron__BTC_WETH.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.BTC],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'SmartChef',
      protocol: 'Magni Finance',
      name: 'BTC-WETH SmartChef',
      riskLevel: 'Medium',
      description: 'A SmartChef strategy that allows users to deposit BTC and WETH to earn yield.',
    },

    cauldron: {
      name: 'BTC-WETH SmartChef Cauldron',
      description: 'This cauldron allows users to deposit BTC and WETH and earn yield through a SmartChef strategy.',
    },
  },

  SimpleCauldron__LBTC: {
    cauldronAddress: ContractMap__localhost.SimpleCauldron__LBTC.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.LBTC],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'Simple',
      protocol: 'Lombard',
      name: 'LBTC Simple',
      riskLevel: 'Low',
      description: 'Hold LBTC and earn yield.',
    },

    cauldron: {
      name: 'LBTC Cauldron',
      description: 'This cauldron allows users to deposit LBTC and earn yield through a Simple strategy.',
    },
  },

  SimpleCauldron__wstETH: {
    cauldronAddress: ContractMap__localhost.SimpleCauldron__wstETH.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.wstETH],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'Simple',
      protocol: 'Magni Finance',
      name: 'wstETH Simple',
      riskLevel: 'Medium',
      description: 'Hold wstETH and earn yield.',
    },

    cauldron: {
      name: 'wstETH Cauldron',
      description: 'This cauldron allows users to deposit wstETH and earn yield through a Simple strategy.',
    },
  },

  SimpleCauldron__lstBTC: {
    cauldronAddress: ContractMap__localhost.SimpleCauldron__lstBTC.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.lstBTC],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'Simple',
      protocol: 'Magni Finance',
      name: 'lstBTC Simple',
      riskLevel: 'Medium',
      description: 'Hold lstBTC and earn yield.',
    },

    cauldron: {
      name: 'lstBTC Cauldron',
      description: 'This cauldron allows users to deposit lstBTC and earn yield through a Simple strategy.',
    },
  },

  SimpleCauldron__bfBTC: {
    cauldronAddress: ContractMap__localhost.SimpleCauldron__bfBTC.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.bfBTC],
    debtTokens: [TokenMap__localhost.mBTC],

    strategy: {
      type: 'Simple',
      protocol: 'BitFi',
      name: 'bfBTC Simple',
      riskLevel: 'Medium',
      description: 'Hold bfBTC and earn yield.',
    },

    cauldron: {
      name: 'bfBTC Cauldron',
      description: 'This cauldron allows users to deposit bfBTC and earn yield through a Simple strategy.',
    },
  },

  SimpleCauldron__stCORE: {
    cauldronAddress: ContractMap__localhost.SimpleCauldron__stCORE.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.WCORE, TokenMap__localhost.stCORE],
    debtTokens: [TokenMap__localhost.mCORE],

    strategy: {
      type: 'Simple',
      protocol: 'CoreDAO',
      name: 'stCORE Simple',
      riskLevel: 'Medium',
      description: 'Hold stCORE or WETH and earn yield.',
    },

    cauldron: {
      name: 'stCORE Cauldron',
      description: 'This cauldron allows users to deposit stCORE or WCORE and earn yield through a Simple strategy.',
    },
  },

  SimpleCauldron__stKAIA: {
    cauldronAddress: ContractMap__localhost.SimpleCauldron__stKAIA.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.stKAIA],
    debtTokens: [TokenMap__localhost.mKAIA],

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
    cauldronAddress: ContractMap__localhost.SimpleCauldron__wgcKAIA.address as `0x${string}`,
    collateralTokens: [TokenMap__localhost.wgcKAIA],
    debtTokens: [TokenMap__localhost.mKAIA],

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
