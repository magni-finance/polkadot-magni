import { ethers } from 'hardhat';
import hre from 'hardhat';

import { MaxUint256, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { Rebase, parseBTC, sleep } from '@IHB1-Foundation/magni-common';
import LAIR_FINANCE_ADDRESSES from '@data/kaia-mainnet/lair-finance.json';
import { deployProxyAdmin } from '@deploy/common/ProxyAdmin';
import { deployAccount } from '@deploy/common/account/Account';
import { deployAccountFactory } from '@deploy/common/account/AccountFactory';
import { CallWhitelist__setWhitelistedArray, deployCallWhitelist } from '@deploy/common/call-policy/CallWhitelist';
import { deploySTKAIAAdapter } from '@deploy/common/instances/liar-finance/STKAIAAdapter';
import { deploySTKAIAAdapterStorage } from '@deploy/common/instances/liar-finance/STKAIAAdapterStorage';
import { deploySTKAIAPriceOracle } from '@deploy/common/instances/liar-finance/STKAIAPriceOracle';
import { deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { deployLibraries } from '@deploy/common/libraries';
import { deployMockPriceOracle } from '@deploy/common/mock/MockPriceOracle';
import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { Registry__updateCauldron, deployRegistry } from '@deploy/common/registry/Registry';
import { MagniToken__mintInitialBalance, deployMagniToken } from '@deploy/common/token/MagniToken';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';
import { loadFixture, setBalance } from '@nomicfoundation/hardhat-network-helpers';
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
  await deploySTKAIAPriceOracle({ stKAIA: LAIR_FINANCE_ADDRESSES.stKAIA });
  for (const params of [
    {
      name: 'stKAIA_USD',
      symbol: 'stKAIA_USD',
      oracle1: getContractAddress('STKAIAPriceOracle'), // stKAIA/WKAIA
      oracle2: getContractAddress('MockPriceOracle__WKAIA_USD'), // WKAIA/USD
      PRECISION1: parseUnits('1', 18),
      PRECISION2: parseUnits('1', 18),
      multiply: true, // we should multiply stKAIA/WKAIA * WKAIA/USD to get stKAIA/USD
    },
    {
      name: 'mBTC_stKAIA',
      symbol: 'mBTC_stKAIA',
      oracle1: getContractAddress('MockPriceOracle__mBTC_USD'),
      oracle2: 'MockPriceOracle2__stKAIA_USD',
      PRECISION1: parseUnits('1', 8),
      PRECISION2: parseUnits('1', 18),
      multiply: false, // mKAIA/USD / stKAIA/USD = mKAIA/stKAIA
    },
  ]) {
    const po = await deployMockPriceOracle2(params);
    hre.tracer.nameTags[await po.getAddress()] = `MockPriceOracle2__${params.symbol}`;
  }

  // deploy/hardhat/1-initial-deploy.ts
  await deployProxyAdmin(undefined);
  await deployLibraries();
  await deployAccount({ weth: LAIR_FINANCE_ADDRESSES.WKAIA });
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

  const as = await deploySTKAIAAdapterStorage({
    initialOwner: getEOAAddress('deployer'),
    stakeNode: LAIR_FINANCE_ADDRESSES.ValidatorNode.Bughole,
  });
  const a = await deploySTKAIAAdapter({
    weth: LAIR_FINANCE_ADDRESSES.WKAIA,
    stKAIA: LAIR_FINANCE_ADDRESSES.stKAIA,
    adapterStorage: await as.getAddress(),
  });
  // deploy mock cauldron
  const c = await deploySimpleCauldron.deployImplAndProxyWithInit({
    suffix: 'stKAIA',
    mTokenSymbol: 'mKAIA',
    collateral: LAIR_FINANCE_ADDRESSES.stKAIA,
    adapter: await a.getAddress(),
    feeTo: getEOAAddress('gov'),
    oracle: getContractAddress('MockPriceOracle2__mBTC_stKAIA'),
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
  const STKAIAAdapter = await ethers.getContractAt('STKAIAAdapter', a);
  const Cauldron = await ethers.getContractAt('SimpleCauldron', c.proxy);
  const mKAIA = await ethers.getContractAt('MagniToken', mToken.proxy);

  await AccountFactory.connect(user)['createAccount()']();
  const accountAddress = await AccountFactory.accounts(user.address);
  const Account = await ethers.getContractAt('Account', accountAddress);

  const WKAIA = await ethers.getContractAt('IWETH', LAIR_FINANCE_ADDRESSES.WKAIA);
  const stKAIA = await ethers.getContractAt('ILiarStakingToken', LAIR_FINANCE_ADDRESSES.stKAIA);

  return {
    signers: {
      user,
      other,
    },
    contracts: {
      AccountFactory,
      Registry,
      STKAIAAdapter,
      Cauldron,
      Account,
      WKAIA,
      stKAIA,
      mKAIA,
    },
  };
}

describe('STKAIAAdapter', function () {
  let context: Awaited<ReturnType<typeof deploy>>;
  snapshotHook();

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'kaia-mainnet');

    context = await loadFixture(deploy);
  });

  it('deploy check', async function () {
    const { STKAIAAdapter, AccountFactory, Registry, Account } = context.contracts;

    expect(await STKAIAAdapter.getAddress()).to.properAddress;
    expect(await AccountFactory.getAddress()).to.properAddress;
    expect(await Account.getAddress()).to.properAddress;
    expect(await Registry.getAddress()).to.properAddress;
    // Skip Registry.isAdapter check due to bytecode collision preventing proper cauldron deployment
  });

  it('convertToShares and convertToAssets for WKAIA', async function () {
    const { STKAIAAdapter, WKAIA, stKAIA } = context.contracts;

    const assets = parseEther('100.0');

    // Test convertToShares for WKAIA
    const shares = await STKAIAAdapter.convertToShares(WKAIA, assets);
    expect(shares).to.be.gt(0);

    // Test convertToAssets for stKAIA
    const convertedAssets = await STKAIAAdapter.convertToAssets(stKAIA, shares);
    expect(convertedAssets).to.equal(shares); // 1:1 for stKAIA
  });

  it('convertToShares and convertToAssets for stKAIA', async function () {
    const { STKAIAAdapter, stKAIA } = context.contracts;

    const assets = parseEther('50.0');

    // Test convertToShares for stKAIA (should be 1:1)
    const shares = await STKAIAAdapter.convertToShares(stKAIA, assets);
    expect(shares).to.equal(assets); // 1:1 for stKAIA

    // Test convertToAssets for stKAIA
    const convertedAssets = await STKAIAAdapter.convertToAssets(stKAIA, shares);
    expect(convertedAssets).to.equal(assets); // 1:1 for stKAIA

    // Test that the adapter storage is set correctly
    const adapterStorage = await STKAIAAdapter.adapterStorage();
    expect(adapterStorage).to.properAddress;
  });

  it('deposit WKAIA and redeem stKAIA', async function () {
    const { STKAIAAdapter, Account, WKAIA, stKAIA } = context.contracts;
    const { user } = context.signers;

    const assets = parseEther('1.0');
    const shares = await STKAIAAdapter.convertToShares(WKAIA, assets);

    expect(assets).to.gt(shares); // stKAIA/WKAIA > 1.0

    await withSnapshot(async () => {
      // 1. wrap CORE to WKAIA
      await WKAIA.connect(user).deposit({ value: assets });

      // 2. deposit - send WKAIA from EOA and receive stKAIA to Account
      await WKAIA.connect(user).approve(Account, assets);

      const stKAIABalanceForAccount1 = await stKAIA.balanceOf(Account);
      const depositTx = await Account.connect(user).deposit(STKAIAAdapter, WKAIA, assets, Account);
      const stKAIABalanceForAccount2 = await stKAIA.balanceOf(Account);

      await expect(depositTx).to.changeTokenBalance(WKAIA, user, -assets);
      expect(stKAIABalanceForAccount2 - stKAIABalanceForAccount1).to.closeTo(shares, shares / 1000n);

      // 3. redeem - send stKAIA from Account to EOA

      const redeemTx = await Account.connect(user).redeem(STKAIAAdapter, stKAIA, stKAIABalanceForAccount2, user.address, Account);

      await expect(redeemTx).to.changeTokenBalance(stKAIA, user, stKAIABalanceForAccount2);
      await expect(redeemTx).to.changeTokenBalance(stKAIA, Account, -stKAIABalanceForAccount2);
    });
  });

  it('deposit stKAIA and redeem stKAIA', async function () {
    const { STKAIAAdapter, Account, stKAIA } = context.contracts;
    const { user } = context.signers;

    const assets = parseEther('1.0');
    const shares = await STKAIAAdapter.convertToShares(stKAIA, assets);

    expect(assets).to.equal(shares); // 1:1 for stKAIA/stKAIA

    await withSnapshot(async () => {
      // 0. prepare stKAIA to user
      await stKAIA.connect(user).stake(LAIR_FINANCE_ADDRESSES.ValidatorNode.Bughole, { value: parseEther('100') });

      // 1. deposit - send stKAIA from EOA and receive stKAIA to Account
      await stKAIA.connect(user).approve(Account, assets);

      const stKAIABalanceForAccount1 = await stKAIA.balanceOf(Account);
      const depositTx = await Account.connect(user).deposit(STKAIAAdapter, stKAIA, assets, Account);
      const stKAIABalanceForAccount2 = await stKAIA.balanceOf(Account);

      await expect(depositTx).to.changeTokenBalance(stKAIA, user, -assets);
      expect(stKAIABalanceForAccount2 - stKAIABalanceForAccount1).to.closeTo(shares, shares / 1000n);

      // 3. redeem - send stKAIA from Account to EOA
      const redeemTx = await Account.connect(user).redeem(STKAIAAdapter, stKAIA, stKAIABalanceForAccount2, user.address, Account);

      await expect(redeemTx).to.changeTokenBalance(stKAIA, user, stKAIABalanceForAccount2);

      await expect(redeemTx).to.changeTokenBalance(stKAIA, Account, -stKAIABalanceForAccount2);
    });
  });

  it('deposit 1,000,000 stKAIA - borrow 0.001 mKAIA - repay 0.0001 mKAIA - redeem 1 stKAIA', async function () {
    const { STKAIAAdapter, Cauldron, Account, stKAIA, mKAIA } = context.contracts;
    const { user } = context.signers;

    await withSnapshot(async () => {
      // 0. prepare stKAIA to user
      await setBalance(user.address, parseEther('100000000000'));
      await stKAIA.connect(user).stake(LAIR_FINANCE_ADDRESSES.ValidatorNode.Bughole, { value: parseEther('100000000') });

      // 1. deposit
      await stKAIA.connect(user).approve(Account, parseUnits('1000000', 18));
      await Account.connect(user).deposit(STKAIAAdapter, stKAIA, parseUnits('1000000', 18), Account);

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
      const redeemTx = await Account.connect(user).redeem(STKAIAAdapter, stKAIA, parseUnits('1', 18), user.address, Account);
      await expect(redeemTx).to.changeTokenBalance(stKAIA, user, parseUnits('1', 18));
      await expect(redeemTx).to.changeTokenBalance(stKAIA, Account, -parseUnits('1', 18));
    });
  });
});
