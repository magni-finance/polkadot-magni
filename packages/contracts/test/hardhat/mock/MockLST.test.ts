import { ethers } from 'hardhat';

import { formatUnits, parseUnits } from 'ethers';

import { expect } from 'chai';

import { loadFixture, time } from '@nomicfoundation/hardhat-network-helpers';
import { skipIfNotNetwork } from '@test/utils';
import { MockERC20, MockLST } from '@typechain-types';

const APR_7 = parseUnits('0.07', 18);
const HOURLY_RATE_7APR = APR_7 / 365n / 24n;
const PRECISION_18 = parseUnits('1', 18);

async function initialDeploy() {
  const Asset: MockERC20 = await (await ethers.getContractFactory('MockERC20')).deploy('mock-asset', 'MA', 18);
  const LST: MockLST = await (
    await ethers.getContractFactory('MockLST')
  ).deploy('mock-lst', 'MLST', Asset, PRECISION_18, HOURLY_RATE_7APR, parseUnits('1000000', 18));

  return { Asset, LST };
}

describe('MockLST', function () {
  let Asset: MockERC20;
  let LST: MockLST;

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    const fixture = await loadFixture(initialDeploy);

    Asset = fixture.Asset;
    LST = fixture.LST;
  });

  it('should have correct name and symbol', async function () {
    expect(await LST['name()']()).to.equal('mock-lst');
    expect(await LST['symbol()']()).to.equal('MLST');
  });

  it('initial price should be 1.0', async function () {
    expect(await LST.shareToAssetsPrice()).to.equal(PRECISION_18);
  });

  it('should mint and redeem after 1 hour correctly', async function () {
    const [, user] = await ethers.getSigners();

    await Asset.mint(user, parseUnits('1000', 18));
    await Asset.connect(user).approve(LST, parseUnits('1000', 18));

    await LST.connect(user)['deposit(uint256,address)'](parseUnits('100', 18), user);
    expect(await LST.balanceOf(user)).to.equal(parseUnits('100', 18));
    expect(await Asset.balanceOf(user)).to.equal(parseUnits('900', 18));

    // after 1 hour, price should be increased by hourly rate
    await time.increase(3600);
    const priceAfter1Hour = await LST.shareToAssetsPrice();
    expect(priceAfter1Hour).to.be.gt(PRECISION_18);

    // redeem 50 shares
    await LST.connect(user).redeem(parseUnits('50', 18), user, user);
    expect(await LST.balanceOf(user)).to.equal(parseUnits('50', 18));
    const expectedAssets = (parseUnits('50', 18) * priceAfter1Hour) / PRECISION_18;
    expect(await Asset.balanceOf(user)).to.equal(parseUnits('900', 18) + expectedAssets);
  });

  describe('after 1 hour', function () {
    beforeEach(async function () {
      await time.increase(3600);
    });

    it('price should be increased by hourly rate', async function () {
      const priceAfter1Hour = await LST.shareToAssetsPrice();
      expect(priceAfter1Hour).to.be.eq(PRECISION_18 + HOURLY_RATE_7APR);
    });

    it('should mint and redeem correctly', async function () {
      const [, user] = await ethers.getSigners();

      await Asset.mint(user, parseUnits('1000', 18));
      await Asset.connect(user).approve(LST, parseUnits('1000', 18));

      const priceAfter1Hour = await LST.shareToAssetsPrice();

      await LST.connect(user)['deposit(uint256,address)'](parseUnits('100', 18), user);
      expect(await LST.balanceOf(user)).to.equal((parseUnits('100', 18) * PRECISION_18) / priceAfter1Hour);
      expect(await Asset.balanceOf(user)).to.equal(parseUnits('900', 18));

      const shareBalanceAfter1Hour = await LST.balanceOf(user);

      await time.increase(3600);

      const priceAfter2Hour = await LST.shareToAssetsPrice();

      // redeem 50 shares
      await LST.connect(user).redeem(parseUnits('50', 18), user, user);
      expect(await LST.balanceOf(user)).to.equal(shareBalanceAfter1Hour - parseUnits('50', 18));
      const expectedAssets = (parseUnits('50', 18) * priceAfter2Hour) / PRECISION_18;
      expect(await Asset.balanceOf(user)).to.equal(parseUnits('900', 18) + expectedAssets);
    });
  });
});
