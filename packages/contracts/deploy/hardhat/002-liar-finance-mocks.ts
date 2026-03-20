import { deployMockstKAIA } from '@deploy/common/instances/liar-finance/MockstKAIA';
import { deploySTKAIAPriceOracle } from '@deploy/common/instances/liar-finance/STKAIAPriceOracle';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };
  await deployMockstKAIA(undefined, opts);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
