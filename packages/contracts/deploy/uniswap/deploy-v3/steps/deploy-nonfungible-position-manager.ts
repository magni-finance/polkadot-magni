import NonfungiblePositionManager from '@uniswap/v3-periphery/artifacts/contracts/NonfungiblePositionManager.sol/NonfungiblePositionManager.json';

import createDeployContractStep from './meta/createDeployContractStep';

export const DEPLOY_NONFUNGIBLE_POSITION_MANAGER = createDeployContractStep({
  key: 'nonfungibleTokenPositionManager',
  artifact: NonfungiblePositionManager,
  computeArguments(state, config) {
    if (state.v3CoreFactory === undefined) {
      throw new Error('Missing V3 Core Factory');
    }
    if (state.descriptorProxy === undefined) {
      throw new Error('Missing NonfungibleTokenDescriptorProxyAddress');
    }

    return [state.v3CoreFactory, config.weth9Address, state.descriptorProxy];
  },
});
