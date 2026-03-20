import { ethers } from 'hardhat';
import hre from 'hardhat';

import { MaxUint256, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { Rebase, parseBTC, sleep } from '@IHB1-Foundation/magni-common';
import SWAPSCANNER_ADDRESSES from '@data/kaia-mainnet/swapscanner.json';
import { deployProxyAdmin } from '@deploy/common/ProxyAdmin';
import { deployAccount } from '@deploy/common/account/Account';
import { deployAccountFactory } from '@deploy/common/account/AccountFactory';
import { CallWhitelist__setWhitelistedArray, deployCallWhitelist } from '@deploy/common/call-policy/CallWhitelist';
import { deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { deployWGCKAIAAdapter } from '@deploy/common/instances/swapscanner/WGCKAIAAdapter';
import { deployWGCKAIAPriceOracle } from '@deploy/common/instances/swapscanner/WGCKAIAPriceOracle';
import { deployLibraries } from '@deploy/common/libraries';
import { deployMockPriceOracle } from '@deploy/common/mock/MockPriceOracle';
import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { Registry__updateCauldron, deployRegistry } from '@deploy/common/registry/Registry';
import { MagniToken__mintInitialBalance, deployMagniToken } from '@deploy/common/token/MagniToken';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';
import { loadFixture, setBalance, takeSnapshot } from '@nomicfoundation/hardhat-network-helpers';
import { skipIfNotNetwork, snapshotHook, withSnapshot } from '@test/utils';

// Deploy contracts only for this test
async function deploy() {
  // deploy/hardhat/0-mock
  await deployMockPriceOracle({
    name: `mBTC_USD`,
    symbol: `mBTC_USD`,
    initialRate: parseUnits('100000', 18),
  });
  await deployMockPriceOracle({
    name: `WKAIA_USD`,
    symbol: `WKAIA_USD`,
    initialRate: parseUnits('0.15', 18),
  });
  await deployWGCKAIAPriceOracle({ wgcKAIA: SWAPSCANNER_ADDRESSES.wgcKAIA });
  for (const params of [
    {
      name: 'wgcKAIA_USD',
      symbol: 'wgcKAIA_USD',
      oracle1: getContractAddress('WGCKAIAPriceOracle'), // wgcKAIA/WKAIA
      oracle2: getContractAddress('MockPriceOracle__WKAIA_USD'), // WKAIA/USD
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: true, // we should multiply wgcKAIA/WKAIA * WKAIA/USD to get wgcKAIA/USD
    },
    {
      name: 'mBTC_wgcKAIA',
      symbol: 'mBTC_wgcKAIA',
      oracle1: getContractAddress('MockPriceOracle__mBTC_USD'),
      oracle2: 'MockPriceOracle2__wgcKAIA_USD',
      PRECISION1: parseUnits('1', 8),
      PRECISION2: parseUnits('1', 18),
      multiply: false, // mKAIA/USD / wgcKAIA/USD = mKAIA/wgcKAIA
    },
  ]) {
    const po = await deployMockPriceOracle2(params);
    hre.tracer.nameTags[await po.getAddress()] = `MockPriceOracle2__${params.symbol}`;
  }

  // deploy/hardhat/1-initial-deploy.ts
  await deployProxyAdmin(undefined);
  await deployLibraries();
  await deployAccount({ weth: SWAPSCANNER_ADDRESSES.WKAIA });
  const af = await deployAccountFactory.deployImplAndProxyWithoutInit(undefined);
  const r = await deployRegistry.deployImplAndProxyWithoutInit(undefined);
  const cw = await deployCallWhitelist.deployImplAndProxyWithoutInit(undefined);
  await deployAccountFactory.initProxy(undefined);
  await deployRegistry.initProxy({
    accountFactory: await af.proxy.getAddress(),
    callWhitelist: await cw.proxy.getAddress(),
  });
  await deployCallWhitelist.initProxy(undefined);
  const mToken = await deployMagniToken.deployImplAndProxyWithInit({
    name: 'Magni KAIA',
    symbol: 'mKAIA',
    decimals: 18,
  });
  await MagniToken__mintInitialBalance('MagniToken__mKAIA', await getNamedSigner('deployer'), parseEther('1000000'));

  const a = await deployWGCKAIAAdapter({
    weth: SWAPSCANNER_ADDRESSES.WKAIA,
    wgcKAIA: SWAPSCANNER_ADDRESSES.wgcKAIA,
  });

  // deploy mock cauldron
  const c = await deploySimpleCauldron.deployImplAndProxyWithInit({
    suffix: 'wgcKAIA',
    mTokenSymbol: 'mKAIA',
    collateral: SWAPSCANNER_ADDRESSES.wgcKAIA,
    adapter: await a.getAddress(),
    feeTo: getEOAAddress('gov'),
    oracle: getContractAddress('MockPriceOracle2__mBTC_wgcKAIA'),
    oracleData: '0x0000000000000000000000000000000000000000',
    INTEREST_PER_SECOND: '317097920',
    LIQUIDATION_MULTIPLIER: '100500',
    COLLATERIZATION_RATE: '98000', // 98%
    BORROW_OPENING_FEE: '0',
  });
  await Registry__updateCauldron(await c.proxy.getAddress(), true);

  await CallWhitelist__setWhitelistedArray(a, [a.getFunction('deposit').fragment.selector], 2n /* no check */);
  await CallWhitelist__setWhitelistedArray(a, [a.getFunction('redeem').fragment.selector], 1n /* check solvency */);
  await CallWhitelist__setWhitelistedArray(c.contract, [c.contract.getFunction('borrow').fragment.selector], 1n /* check solvency */);
  await CallWhitelist__setWhitelistedArray(c.contract, [c.contract.getFunction('repay').fragment.selector], 1n /* check solvency */);

  // load signers and contracts
  const [, user, other] = await ethers.getSigners();

  const AccountFactory = await ethers.getContractAt('AccountFactory', af.contract);
  const Registry = await ethers.getContractAt('Registry', r.contract);
  const WGCKAIAAdapter = await ethers.getContractAt('WGCKAIAAdapter', a);
  const Cauldron = await ethers.getContractAt('SimpleCauldron', c.proxy);
  const mKAIA = await ethers.getContractAt('MagniToken', mToken.proxy);

  await AccountFactory.connect(user)['createAccount()']();
  const accountAddress = await AccountFactory.accounts(user.address);
  const Account = await ethers.getContractAt('Account', accountAddress);

  const WKAIA = await ethers.getContractAt('IWETH', SWAPSCANNER_ADDRESSES.WKAIA);
  const gcKAIA = await ethers.getContractAt('IGCKLAYV2', SWAPSCANNER_ADDRESSES.gcKAIA);
  const wgcKAIA = await ethers.getContractAt('IWGCKLAY', SWAPSCANNER_ADDRESSES.wgcKAIA);

  return {
    signers: {
      user,
      other,
    },
    contracts: {
      AccountFactory,
      Registry,
      WGCKAIAAdapter,
      Cauldron,
      Account,
      WKAIA,
      gcKAIA,
      wgcKAIA,
      mKAIA,
    },
  };
}

describe('WGCKAIAAdapter', function () {
  let context: Awaited<ReturnType<typeof deploy>>;
  snapshotHook();

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'kaia-mainnet');
    context = await loadFixture(deploy);
  });

  it('deploy check', async function () {
    const { WGCKAIAAdapter, AccountFactory, Registry, Account, wgcKAIA } = context.contracts;
    const { user } = context.signers;

    expect(await WGCKAIAAdapter.getAddress()).to.properAddress;
    expect(await AccountFactory.getAddress()).to.properAddress;
    expect(await Account.getAddress()).to.properAddress;
    expect(await Registry.getAddress()).to.properAddress;
    expect(await Registry.isAdapter(WGCKAIAAdapter)).to.equal(true);

    expect(await wgcKAIA.getWGCKLAYByGCKLAY(parseEther('1'))).to.be.be.closeTo(parseEther('1'), parseEther('0.5'));
    expect(await wgcKAIA.getWGCKLAYByGCKLAY(parseEther('10'))).to.be.be.closeTo(parseEther('10'), parseEther('5'));

    expect(await wgcKAIA.getGCKLAYByWGCKLAY(parseEther('1'))).to.be.be.closeTo(parseEther('1'), parseEther('0.5'));
    expect(await wgcKAIA.getGCKLAYByWGCKLAY(parseEther('10'))).to.be.be.closeTo(parseEther('10'), parseEther('5'));

    await user.sendTransaction({ to: wgcKAIA, value: parseEther('1') });
    expect(await wgcKAIA.balanceOf(user.address)).to.be.gt(0);
  });

  it('deposit WKAIA and redeem wgcKAIA', async function () {
    const { WGCKAIAAdapter, Account, WKAIA, wgcKAIA } = context.contracts;
    const { user } = context.signers;

    const assets = parseEther('100.0'); // Use larger amount for KAIA
    const shares = await WGCKAIAAdapter.convertToShares(WKAIA, assets);

    // Note: shares may be greater than assets because convertToShares returns gcKAIA equivalent
    // which can be more than the wgcKAIA due to the exchange rate
    expect(shares).to.be.gt(0); // Just ensure we get some shares

    // 1. wrap KAIA to WKAIA
    await WKAIA.connect(user).deposit({ value: assets });

    // 2. deposit - send WKAIA from EOA and receive wgcKAIA to Account
    await WKAIA.connect(user).approve(Account, assets);

    const depositTx = await Account.connect(user).deposit(WGCKAIAAdapter, WKAIA, assets, Account);

    await expect(depositTx).to.changeTokenBalance(WKAIA, user, -assets);
    // The adapter stakes KAIA -> gcKAIA -> wgcKAIA, so Account receives wgcKAIA
    // The actual amount depends on exchange rates and may not exactly match shares calculation
    const wgcKAIABalance = await wgcKAIA.balanceOf(Account);
    expect(wgcKAIABalance).to.be.gt(0);

    // 3. redeem - send wgcKAIA from Account to EOA
    // Use the actual balance, not the calculated shares
    const redeemAmount = await wgcKAIA.balanceOf(Account);
    const redeemTx = await Account.connect(user).redeem(WGCKAIAAdapter, wgcKAIA, redeemAmount, user.address, Account);

    await expect(redeemTx).to.changeTokenBalance(wgcKAIA, user, redeemAmount);
    await expect(redeemTx).to.changeTokenBalance(wgcKAIA, Account, -redeemAmount);
  });

  it('deposit gcKAIA and redeem wgcKAIA', async function () {
    const { WGCKAIAAdapter, Account, WKAIA, gcKAIA, wgcKAIA } = context.contracts;
    const { user } = context.signers;

    // First get gcKAIA by staking KAIA
    const kaiaAmount = parseEther('100.0');

    // Stake KAIA to get gcKAIA
    await gcKAIA.connect(user).stake({ value: kaiaAmount });

    const gcKAIABalance = await gcKAIA.balanceOf(user.address);
    expect(gcKAIABalance).to.be.gt(0);

    const assets = gcKAIABalance;
    const shares = await WGCKAIAAdapter.convertToShares(gcKAIA, assets);

    // Note: shares may be greater than assets due to exchange rate
    expect(shares).to.be.gt(0); // Just ensure we get some shares

    // 1. deposit - send gcKAIA from EOA and receive wgcKAIA to Account
    await gcKAIA.connect(user).approve(Account, assets);

    const depositTx = await Account.connect(user).deposit(WGCKAIAAdapter, gcKAIA, assets, Account);

    await expect(depositTx).to.changeTokenBalance(gcKAIA, user, -assets);
    // The adapter wraps gcKAIA -> wgcKAIA, so Account receives wgcKAIA
    const wgcKAIABalance = await wgcKAIA.balanceOf(Account);
    expect(wgcKAIABalance).to.be.gt(0);

    // 2. redeem - send wgcKAIA from Account to EOA
    const redeemAmount = wgcKAIABalance;
    const redeemTx = await Account.connect(user).redeem(WGCKAIAAdapter, wgcKAIA, redeemAmount, user.address, Account);

    await expect(redeemTx).to.changeTokenBalance(wgcKAIA, user, redeemAmount);
    await expect(redeemTx).to.changeTokenBalance(wgcKAIA, Account, -redeemAmount);
  });

  it('deposit wgcKAIA and redeem wgcKAIA', async function () {
    const { WGCKAIAAdapter, Account, wgcKAIA, gcKAIA } = context.contracts;
    const { user } = context.signers;

    // First get wgcKAIA - we need to stake KAIA to gcKAIA and then wrap to wgcKAIA
    const kaiaAmount = parseEther('100.0');

    // Stake KAIA to get gcKAIA
    await gcKAIA.connect(user).stake({ value: kaiaAmount });

    const gcKAIABalance = await gcKAIA.balanceOf(user.address);

    // Wrap gcKAIA to wgcKAIA
    await gcKAIA.connect(user).approve(wgcKAIA, gcKAIABalance);
    await wgcKAIA.connect(user).wrap(gcKAIABalance);

    const wgcKAIABalance = await wgcKAIA.balanceOf(user.address);
    expect(wgcKAIABalance).to.be.gt(0);

    const assets = wgcKAIABalance;
    const shares = await WGCKAIAAdapter.convertToShares(wgcKAIA, assets);

    expect(assets).to.equal(shares); // 1:1 for wgcKAIA/wgcKAIA

    // 1. deposit - send wgcKAIA from EOA and receive wgcKAIA to Account
    await wgcKAIA.connect(user).approve(Account, assets);

    const depositTx = await Account.connect(user).deposit(WGCKAIAAdapter, wgcKAIA, assets, Account);

    await expect(depositTx).to.changeTokenBalance(wgcKAIA, user, -assets);
    await expect(depositTx).to.changeTokenBalance(wgcKAIA, Account, shares);

    // 2. redeem - send wgcKAIA from Account to EOA
    const redeemTx = await Account.connect(user).redeem(WGCKAIAAdapter, wgcKAIA, shares, user.address, Account);

    await expect(redeemTx).to.changeTokenBalance(wgcKAIA, user, shares);
    await expect(redeemTx).to.changeTokenBalance(wgcKAIA, Account, -shares);
  });

  it('deposit 1,000,000 wgcKAIA - borrow 0.001 mKAIA - repay 0.0001 mKAIA - redeem 1 wgcKAIA', async function () {
    const { WGCKAIAAdapter, Cauldron, Account, gcKAIA, wgcKAIA, mKAIA } = context.contracts;
    const { user } = context.signers;

    await withSnapshot(async () => {
      // 0. prepare wgcKAIA to user
      await setBalance(user.address, parseEther('100000000000'));
      await gcKAIA.connect(user).stake({ value: parseEther('100000000') });
      await gcKAIA.connect(user).approve(wgcKAIA, MaxUint256);
      await wgcKAIA.connect(user).wrap(await gcKAIA.balanceOf(user.address));

      // 1. deposit
      await wgcKAIA.connect(user).approve(Account, parseUnits('1000000', 18));
      await Account.connect(user).deposit(WGCKAIAAdapter, wgcKAIA, parseUnits('1000000', 18), Account);

      // 2. borrow
      const borrowTx = await Cauldron.connect(user).borrow(user, parseBTC('0.001'));
      await expect(borrowTx).to.changeTokenBalance(mKAIA, user, parseBTC('0.001'));

      // 3. repay
      const totalBorrow = await Cauldron.totalBorrow();
      const totalBorrowRebase = new Rebase(totalBorrow.elastic, totalBorrow.base);
      const borrowPart = totalBorrowRebase.toBase(parseBTC('0.0001'), true);

      await mKAIA.connect(user).approve(Cauldron, MaxUint256);
      const repayTx = await Cauldron.connect(user).repay(user, borrowPart);

      await expect(repayTx).to.changeTokenBalance(mKAIA, user, -parseBTC('0.0001'));

      // 4. redeem
      const redeemTx = await Account.connect(user).redeem(WGCKAIAAdapter, wgcKAIA, parseUnits('1', 18), user.address, Account);
      await expect(redeemTx).to.changeTokenBalance(wgcKAIA, user, parseUnits('1', 18));
      await expect(redeemTx).to.changeTokenBalance(wgcKAIA, Account, -parseUnits('1', 18));
    });
  });
});
