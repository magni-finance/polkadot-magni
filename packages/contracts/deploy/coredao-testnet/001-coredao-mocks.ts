import { parseUnits } from 'ethers';

import { MockEarn__initialize, deployMockEarn } from '@deploy/common/instances/stcore/MockEarn';
import { STCore__setEarnAddress, deployMockSTCore } from '@deploy/common/instances/stcore/MockSTCore';
import { deploySTCorePriceOracle } from '@deploy/common/instances/stcore/STCorePriceOracle';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  const stCORE = await deployMockSTCore(undefined, opts);
  const mockEarn = await deployMockEarn(undefined, opts);
  await MockEarn__initialize({ stCore: stCORE, exchangeRate: parseUnits('1.2', 6) }, opts); // stCORE/CORE = 1.2
  await STCore__setEarnAddress(mockEarn, opts);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
