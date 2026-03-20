import V3Migrator from '@uniswap/v3-periphery/artifacts/contracts/V3Migrator.sol/V3Migrator.json';

import createDeployContractStep from './meta/createDeployContractStep';

export const DEPLOY_V3_MIGRATOR = createDeployContractStep({
  key: 'v3Migrator',
  artifact: V3Migrator,
  computeArguments(state, config) {
    if (state.v3CoreFactory === undefined) {
      throw new Error('Missing V3 Core Factory');
    }
    if (state.nonfungibleTokenPositionManager === undefined) {
      throw new Error('Missing NonfungiblePositionManager');
    }
    return [state.v3CoreFactory, config.weth9Address, state.nonfungibleTokenPositionManager];
  },
});
