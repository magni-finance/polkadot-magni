import TransparentUpgradeableProxy from '@openzeppelin/contracts/build/contracts/TransparentUpgradeableProxy.json';

import createDeployContractStep from './meta/createDeployContractStep';

export const DEPLOY_TRANSPARENT_PROXY_DESCRIPTOR = createDeployContractStep({
  key: 'descriptorProxy',
  artifact: TransparentUpgradeableProxy,
  computeArguments(state) {
    if (state.nonfungibleTokenPositionDescriptor === undefined) {
      throw new Error('Missing NonfungibleTokenPositionDescriptor');
    }
    if (state.proxyAdmin === undefined) {
      throw new Error('Missing ProxyAdmin');
    }
    return [state.nonfungibleTokenPositionDescriptor, state.proxyAdmin, '0x'];
  },
});
