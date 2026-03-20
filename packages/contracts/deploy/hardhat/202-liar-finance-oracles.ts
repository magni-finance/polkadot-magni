import hre from 'hardhat';

import { parseUnits } from 'ethers';

import { deploySTKAIAPriceOracle } from '@deploy/common/instances/liar-finance/STKAIAPriceOracle';
import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  const po = await deploySTKAIAPriceOracle({ stKAIA: getContractAddress('MockstKAIA') }, opts);
  hre.tracer.nameTags[await po.getAddress()] = `STKAIAPriceOracle`;
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
