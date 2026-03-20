import hre from 'hardhat';

import { parseUnits } from 'ethers';

import { expect } from 'chai';

import { deployOraklPriceOracle__wgcKAIA } from '@deploy/common/instances/swapscanner/OraklPriceOracle__wgcKAIA';
import { loadFixture } from '@nomicfoundation/hardhat-network-helpers';
import { skipIfNotNetwork, snapshotHook } from '@test/utils';

// Deploy contracts only for this test
async function deploy() {
  const d = await deployOraklPriceOracle__wgcKAIA(undefined);
  const oracle = await hre.ethers.getContractAt('OraklPriceOracle__wgcKAIA', d);
  hre.tracer.nameTags[await oracle.getAddress()] = 'wgcKAIA/KAIA Price Oracle';

  return { oracle };
}

describe('OraklPriceOracle__wgcKAIA', function () {
  let context: Awaited<ReturnType<typeof deploy>>;
  snapshotHook();

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'kaia-mainnet');

    context = await loadFixture(deploy);
  });

  it('check deployment', async function () {
    const { oracle } = context;

    expect(await oracle.symbol('0x')).to.equal('mBTC/wgcKAIA');
    expect(await oracle.name('0x')).to.equal('mBTC/wgcKAIA');

    const [, price] = await oracle.get('0x');

    // BTC-USDT: 11729649254118 = 117296e8
    // KAIA-USDT: 15916804 = 0.159e8
    // wgcKAIA/KAIA: 942206215549264373 = 0.86e18
    // BTC/wgcKAIA = BTC/USDT / KAIA/USDT / wgcKAIA/KAIA
    //            = 117296   / 0.159     / 0.86
    //            = 857803

    // console.log(`mBTC/wgcKAIA price: ${formatUnits(price, 18 - 8 + 18)} mBTC/wgcKAIA (${price})`);

    expect(price).to.be.closeTo(parseUnits('857803', 18 - 8 + 18), parseUnits('257340', 18 - 8 + 18)); // ~30% error
  });
});
