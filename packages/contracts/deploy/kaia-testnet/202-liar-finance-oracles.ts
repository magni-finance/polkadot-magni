import { parseUnits } from 'ethers';

import ORAKL_TESTNET_ADDRESSES from '@data/kaia-testnet/orakl.json';
import { deploySTKAIAPriceOracle } from '@deploy/common/instances/liar-finance/STKAIAPriceOracle';
import { deployGenericPriceOracle } from '@deploy/common/oracle/GenericPriceOracle';
import { ContractDeployFunctionOpts } from '@deploy/utils';
import { getContractAddress, getNamedSigner } from '@lib';
import { SignerWithAddress } from '@nomicfoundation/hardhat-ethers/signers';

export async function main(signer?: SignerWithAddress) {
  const mockDeployer = signer ?? (await getNamedSigner('mockDeployer'));
  const opts: ContractDeployFunctionOpts = { signer: mockDeployer };

  await deploySTKAIAPriceOracle({ stKAIA: getContractAddress('MockstKAIA') }, opts);
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
