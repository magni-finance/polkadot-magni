import hre from 'hardhat';

import { parseUnits } from 'ethers';

import { expect } from 'chai';

import { deployOraklPriceOracle__stKAIA } from '@deploy/common/instances/liar-finance/OraklPriceOracle__stKAIA';
import { loadFixture } from '@nomicfoundation/hardhat-network-helpers';
import { skipIfNotNetwork, snapshotHook } from '@test/utils';

// Deploy contracts only for this test
async function deploy() {
  const d = await deployOraklPriceOracle__stKAIA(undefined);
  const oracle = await hre.ethers.getContractAt('OraklPriceOracle__stKAIA', d);
  hre.tracer.nameTags[await oracle.getAddress()] = 'stKAIA/KAIA Price Oracle';

  return { oracle };
}

describe('OraklPriceOracle__stKAIA', function () {
  let context: Awaited<ReturnType<typeof deploy>>;

  snapshotHook();

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'kaia-mainnet');

    context = await loadFixture(deploy);
  });

  it('check deployment', async function () {
    const { oracle } = context;

    expect(await oracle.symbol('0x')).to.equal('mBTC/stKAIA');
    expect(await oracle.name('0x')).to.equal('mBTC/stKAIA');

    const [, price] = await oracle.get('0x');

    // BTC-USDT: 11729649254118 = 117296e8
    // KAIA-USDT: 15916804 = 0.159e8
    // stKAIA/KAIA: 942206215549264373 = 0.94e18
    // BTC/stKAIA = BTC/USDT / KAIA/USDT / stKAIA/KAIA
    //            = 117296   / 0.159     / 0.94
    //            = 784798
    // console.log(`mBTC/stKAIA price: ${formatUnits(price, 18 - 8 + 18)} mBTC/stKAIA (${price})`);

    expect(price).to.be.closeTo(parseUnits('784798', 18 - 8 + 18), parseUnits('235439', 18 - 8 + 18)); // ~30% error
  });
});
