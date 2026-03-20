import SwapRouter02 from '@uniswap/swap-router-contracts/artifacts/contracts/SwapRouter02.sol/SwapRouter02.json';

import createDeployContractStep from './meta/createDeployContractStep';

export const DEPLOY_V3_SWAP_ROUTER_02 = createDeployContractStep({
  key: 'swapRouter02',
  artifact: SwapRouter02,
  computeArguments(state, config) {
    if (state.v3CoreFactory === undefined) {
      throw new Error('Missing V3 Core Factory');
    }
    if (state.nonfungibleTokenPositionManager === undefined) {
      throw new Error('Missing NFT manager');
    }

    return [config.v2CoreFactoryAddress, state.v3CoreFactory, state.nonfungibleTokenPositionManager, config.weth9Address];
  },
});
