import ContractMap__coredao_testnet from '@IHB1-Foundation/magni-deployment/data/coredao-testnet/contract.json';

import { CauldronMetadataType } from '../types';
import { TokenMap__coredao_testnet } from './tokens';

export const CauldronMap__coredao_testnet = {
  // ERC4626Cauldron__BTC: {
  //   cauldronAddress: ContractMap__coredao_testnet.ERC4626Cauldron__BTC.address as `0x${string}`,
  //   collateralTokens: [TokenMap__coredao_testnet.BTC],
  //   debtTokens: [TokenMap__coredao_testnet.mBTC],

  //   strategy: {
  //     type: 'ERC4626',
  //     protocol: 'Magni Finance',
  //     name: 'BTC ERC4626',
  //     riskLevel: 'Medium',
  //     description: 'A test ERC4626 vault for BTC.',
  //   },

  //   cauldron: {
  //     name: 'BTC ERC4626 Cauldron',
  //     description: 'This cauldron allows users to deposit BTC and earn yield through an ERC4626 strategy.',
  //   },
  // },

  // ERC4626Cauldron__WETH: {
  //   cauldronAddress: ContractMap__coredao_testnet.ERC4626Cauldron__WETH.address as `0x${string}`,
  //   collateralTokens: [TokenMap__coredao_testnet.WETH],
  //   debtTokens: [TokenMap__coredao_testnet.mBTC],

  //   strategy: {
  //     type: 'ERC4626',
  //     protocol: 'Magni Finance',
  //     name: 'WETH ERC4626',
  //     riskLevel: 'Medium',
  //     description: 'A test ERC4626 vault for WETH.',
  //   },

  //   cauldron: {
  //     name: 'WETH ERC4626 Cauldron',
  //     description: 'This cauldron allows users to deposit WETH and earn yield through an ERC4626 strategy.',
  //   },
  // },

  // SmartChefCauldron__BTC_USDC: {
  //   cauldronAddress: ContractMap__coredao_testnet.SmartChefCauldron__BTC_USDC.address as `0x${string}`,
  //   collateralTokens: [TokenMap__coredao_testnet.BTC],
  //   debtTokens: [TokenMap__coredao_testnet.mBTC],

  //   strategy: {
  //     type: 'SmartChef',
  //     protocol: 'Magni Finance',
  //     name: 'BTC-USDC SmartChef',
  //     riskLevel: 'Medium',
  //     description: 'A SmartChef strategy that allows users to deposit BTC and USDC to earn yield.',
  //   },

  //   cauldron: {
  //     name: 'BTC-USDC SmartChef Cauldron',
  //     description: 'This cauldron allows users to deposit BTC and USDC and earn yield through a SmartChef strategy.',
  //   },
  // },

  // SmartChefCauldron__BTC_WETH: {
  //   cauldronAddress: ContractMap__coredao_testnet.SmartChefCauldron__BTC_WETH.address as `0x${string}`,
  //   collateralTokens: [TokenMap__coredao_testnet.BTC],
  //   debtTokens: [TokenMap__coredao_testnet.mBTC],

  //   strategy: {
  //     type: 'SmartChef',
  //     protocol: 'Magni Finance',
  //     name: 'BTC-WETH SmartChef',
  //     riskLevel: 'Medium',
  //     description: 'A SmartChef strategy that allows users to deposit BTC and WETH to earn yield.',
  //   },

  //   cauldron: {
  //     name: 'BTC-WETH SmartChef Cauldron',
  //     description: 'This cauldron allows users to deposit BTC and WETH and earn yield through a SmartChef strategy.',
  //   },
  // },

  // SimpleCauldron__LBTC: {
  //   cauldronAddress: ContractMap__coredao_testnet.SimpleCauldron__LBTC.address as `0x${string}`,
  //   collateralTokens: [TokenMap__coredao_testnet.LBTC],
  //   debtTokens: [TokenMap__coredao_testnet.mBTC],

  //   strategy: {
  //     type: 'Simple',
  //     protocol: 'Lombard',
  //     name: 'LBTC Simple',
  //     riskLevel: 'Low',
  //     description: 'Hold LBTC and earn yield.',
  //   },

  //   cauldron: {
  //     name: 'LBTC Cauldron',
  //     description: 'This cauldron allows users to deposit LBTC and earn yield through a Simple strategy.',
  //   },
  // },

  // SimpleCauldron__wstETH: {
  //   cauldronAddress: ContractMap__coredao_testnet.SimpleCauldron__wstETH.address as `0x${string}`,
  //   collateralTokens: [TokenMap__coredao_testnet.wstETH],
  //   debtTokens: [TokenMap__coredao_testnet.mBTC],

  //   strategy: {
  //     type: 'Simple',
  //     protocol: 'Magni Finance',
  //     name: 'wstETH Simple',
  //     riskLevel: 'Medium',
  //     description: 'Hold wstETH and earn yield.',
  //   },

  //   cauldron: {
  //     name: 'wstETH Cauldron',
  //     description: 'This cauldron allows users to deposit wstETH and earn yield through a Simple strategy.',
  //   },
  // },

  SimpleCauldron__lstBTC: {
    cauldronAddress: ContractMap__coredao_testnet.SimpleCauldron__lstBTC.address as `0x${string}`,
    collateralTokens: [TokenMap__coredao_testnet.lstBTC],
    debtTokens: [TokenMap__coredao_testnet.mBTC],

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
    cauldronAddress: ContractMap__coredao_testnet.SimpleCauldron__bfBTC.address as `0x${string}`,
    collateralTokens: [TokenMap__coredao_testnet.bfBTC],
    debtTokens: [TokenMap__coredao_testnet.mBTC],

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
    cauldronAddress: ContractMap__coredao_testnet.SimpleCauldron__stCORE.address as `0x${string}`,
    collateralTokens: [TokenMap__coredao_testnet.WCORE, TokenMap__coredao_testnet.stCORE],
    debtTokens: [TokenMap__coredao_testnet.mBTC],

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
} as const satisfies Record<string, CauldronMetadataType>;
