import { ethers } from 'hardhat';

import { parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { parseBTC, sleep } from '@IHB1-Foundation/magni-common';
import { deployProxyAdmin } from '@deploy/common/ProxyAdmin';
import { deployAccount } from '@deploy/common/account/Account';
import { deployAccountFactory } from '@deploy/common/account/AccountFactory';
import { CallWhitelist__setWhitelistedArray, deployCallWhitelist } from '@deploy/common/call-policy/CallWhitelist';
import { deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import { deploySTCoreAdapter } from '@deploy/common/instances/stcore/STCoreAdapter';
import { deploySTCoreAdapterStorage } from '@deploy/common/instances/stcore/STCoreAdapterStorage';
import { deployLibraries } from '@deploy/common/libraries';
import { deployMockPriceOracle } from '@deploy/common/mock/MockPriceOracle';
import { deployMockPriceOracle2 } from '@deploy/common/mock/MockPriceOracle2';
import { Registry__updateCauldron, deployRegistry } from '@deploy/common/registry/Registry';
import { MagniToken__mintInitialBalance, deployMagniToken } from '@deploy/common/token/MagniToken';
import { getContractAddress, getEOAAddress, getNamedSigner } from '@lib';
import { loadFixture } from '@nomicfoundation/hardhat-network-helpers';
import { skipIfNotNetwork, snapshotHook } from '@test/utils';

const CORE_MAINNET_CONTRACTS = {
  WCORE: '0x191e94fa59739e188dce837f7f6978d84727ad01',
  stCORE: '0xb3a8f0f0da9ffc65318aa39e55079796093029ad',
  EARN: '0xf5fA1728bABc3f8D2a617397faC2696c958C3409',

  // https://scan.coredao.org/validators
  stcoreMintValidator: '0x64dB24a662e20bBdF72d1Cc6E973DbB2D12897D5',
};

const delayRpcRequest = async <T>(a: T) => {
  // await sleep(100);
  return a;
};

// Deploy contracts only for this test
async function deploy() {
  // deploy/hardhat/0-mock
  await deployMockPriceOracle({
    name: `mBTC_USD`,
    symbol: `mBTC_USD`,
    initialRate: parseUnits('100000', 18),
  }).then(delayRpcRequest);
  await deployMockPriceOracle({
    name: `stCORE_USD`,
    symbol: `stCORE_USD`,
    initialRate: parseUnits('0.5', 18),
  }).then(delayRpcRequest);
  await deployMockPriceOracle2({
    name: 'mBTC_stCORE',
    symbol: 'mBTC_stCORE',
    oracle1: getContractAddress('MockPriceOracle__mBTC_USD'),
    oracle2: getContractAddress('MockPriceOracle__stCORE_USD'),
    PRECISION1: parseUnits('1', 8),
    PRECISION2: parseUnits('1', 18),
    multiply: false,
  }).then(delayRpcRequest);

  // deploy/hardhat/1-initial-deploy.ts
  await deployProxyAdmin(undefined).then(delayRpcRequest);
  await deployLibraries().then(delayRpcRequest);
  await deployAccount({ weth: CORE_MAINNET_CONTRACTS.WCORE }).then(delayRpcRequest);
  const af = await deployAccountFactory.deployImplAndProxyWithoutInit(undefined).then(delayRpcRequest);
  const r = await deployRegistry.deployImplAndProxyWithoutInit(undefined).then(delayRpcRequest);
  const cw = await deployCallWhitelist.deployImplAndProxyWithoutInit(undefined).then(delayRpcRequest);
  await deployAccountFactory.initProxy(undefined).then(delayRpcRequest);
  await deployRegistry
    .initProxy({
      accountFactory: await af.proxy.getAddress(),
      callWhitelist: await cw.proxy.getAddress(),
    })
    .then(delayRpcRequest);
  await deployCallWhitelist.initProxy(undefined).then(delayRpcRequest);
  const mt = await deployMagniToken
    .deployImplAndProxyWithInit({
      name: 'Magni BTC',
      symbol: 'mBTC',
      decimals: 8,
    })
    .then(delayRpcRequest);
  await MagniToken__mintInitialBalance('MagniToken__mBTC', await getNamedSigner('deployer'), parseBTC('1000000')).then(delayRpcRequest);

  const as = await deploySTCoreAdapterStorage({
    stcoreMintValidator: CORE_MAINNET_CONTRACTS.stcoreMintValidator,
  }).then(delayRpcRequest);
  const a = await deploySTCoreAdapter({
    weth: CORE_MAINNET_CONTRACTS.WCORE,
    stcore: CORE_MAINNET_CONTRACTS.stCORE,
    earn: CORE_MAINNET_CONTRACTS.EARN,
    adapterStorage: await as.getAddress(),
  }).then(delayRpcRequest);

  // deploy mock cauldron
  const c = await deploySimpleCauldron
    .deployImplAndProxyWithInit({
      suffix: 'stCORE',
      mTokenSymbol: 'mBTC',
      collateral: CORE_MAINNET_CONTRACTS.stCORE,
      adapter: await a.getAddress(),
      feeTo: getEOAAddress('gov'),
      oracle: getContractAddress('MockPriceOracle2__mBTC_stCORE'),
      oracleData: '0x0000000000000000000000000000000000000000',
      INTEREST_PER_SECOND: '317097920',
      LIQUIDATION_MULTIPLIER: '100500',
      COLLATERIZATION_RATE: '98000', // 98%
      BORROW_OPENING_FEE: '0',
    })
    .then(delayRpcRequest);

  await Registry__updateCauldron(await c.proxy.getAddress(), true).then(delayRpcRequest);

  await CallWhitelist__setWhitelistedArray(a, [a.getFunction('deposit').fragment.selector], 2n /* no check */).then(delayRpcRequest);
  await CallWhitelist__setWhitelistedArray(a, [a.getFunction('redeem').fragment.selector], 1n /* check solvency */).then(delayRpcRequest);
  await CallWhitelist__setWhitelistedArray(c.contract, [c.contract.getFunction('borrow').fragment.selector], 1n /* check solvency */).then(delayRpcRequest);
  await CallWhitelist__setWhitelistedArray(c.contract, [c.contract.getFunction('borrow').fragment.selector], 1n /* check solvency */).then(delayRpcRequest);

  // load signers and contracts
  const [, user, other] = await ethers.getSigners();

  const AccountFactory = await ethers.getContractAt('AccountFactory', af.contract);
  const Registry = await ethers.getContractAt('Registry', r.contract);
  const STCoreAdapter = await ethers.getContractAt('STCoreAdapter', a);
  const Cauldron = await ethers.getContractAt('SimpleCauldron', c.proxy);

  await AccountFactory.connect(user)['createAccount()']();
  const accountAddress = await AccountFactory.accounts(user.address);
  const Account = await ethers.getContractAt('Account', accountAddress);

  const WCORE = await ethers.getContractAt('IWETH', CORE_MAINNET_CONTRACTS.WCORE);
  const stCORE = await ethers.getContractAt('ISTCore', CORE_MAINNET_CONTRACTS.stCORE);
  const Earn = await ethers.getContractAt('Earn', CORE_MAINNET_CONTRACTS.EARN);

  return {
    signers: {
      user,
      other,
    },
    contracts: {
      AccountFactory,
      Registry,
      STCoreAdapter,
      Cauldron,
      Account,
      WCORE,
      stCORE,
      Earn,
    },
  };
}

describe('STCoreAdapter', function () {
  let context: Awaited<ReturnType<typeof deploy>>;
  snapshotHook();

  beforeEach(async function () {
    skipIfNotNetwork.call(this, 'coredao-mainnet');
    context = await loadFixture(deploy);
  });

  it('deploy check', async function () {
    const { STCoreAdapter, AccountFactory, Registry, Account } = context.contracts;

    expect(await STCoreAdapter.getAddress()).to.properAddress;
    expect(await AccountFactory.getAddress()).to.properAddress;
    expect(await Account.getAddress()).to.properAddress;
    expect(await Registry.getAddress()).to.properAddress;
    expect(await Registry.isAdapter(STCoreAdapter)).to.equal(true);
  });

  it('deposit WCORE and redeem stCORE', async function () {
    const { STCoreAdapter, Account, WCORE, stCORE } = context.contracts;
    const { user } = context.signers;

    const assets = parseEther('1.0');
    const shares = await STCoreAdapter.convertToShares(WCORE, assets).then(delayRpcRequest);

    expect(assets).to.gt(shares); // stCORE/WCORE > 1.0

    // 1. wrap CORE to WCORE
    await WCORE.connect(user).deposit({ value: assets });

    // 2. deposit - send WCORE from EOA and receive stCORE to Account
    await WCORE.connect(user).approve(Account, assets).then(delayRpcRequest);

    const depositTx = await Account.connect(user).deposit(STCoreAdapter, WCORE, assets, Account).then(delayRpcRequest);

    await expect(depositTx).to.changeTokenBalance(WCORE, user, -assets).then(delayRpcRequest);
    await expect(depositTx).to.changeTokenBalance(stCORE, Account, shares).then(delayRpcRequest);

    // 3. redeem - send stCORE from Account to EOA
    const redeemTx = await Account.connect(user).redeem(STCoreAdapter, stCORE, shares, user.address, Account).then(delayRpcRequest);

    await expect(redeemTx).to.changeTokenBalance(stCORE, user, shares).then(delayRpcRequest);
    await expect(redeemTx).to.changeTokenBalance(stCORE, Account, -shares).then(delayRpcRequest);
  });

  it('deposit stCORE and redeem stCORE', async function () {
    const { STCoreAdapter, Account, stCORE, Earn } = context.contracts;
    const { user } = context.signers;

    // prepare stCORE to user
    await Earn.connect(user).mint(CORE_MAINNET_CONTRACTS.stcoreMintValidator, { value: parseEther('100') });

    const assets = parseEther('1.0');
    const shares = await STCoreAdapter.convertToShares(stCORE, assets).then(delayRpcRequest);

    expect(assets).to.equal(shares); // 1:1 for stCORE/stCORE

    // 1. deposit - send stCORE from EOA and receive stCORE to Account
    await stCORE.connect(user).approve(Account, assets).then(delayRpcRequest);

    const depositTx = await Account.connect(user).deposit(STCoreAdapter, stCORE, assets, Account).then(delayRpcRequest);

    await expect(depositTx).to.changeTokenBalance(stCORE, user, -assets).then(delayRpcRequest);
    await expect(depositTx).to.changeTokenBalance(stCORE, Account, shares).then(delayRpcRequest);

    // 3. redeem - send stCORE from Account to EOA

    const redeemTx = await Account.connect(user).redeem(STCoreAdapter, stCORE, shares, user.address, Account).then(delayRpcRequest);

    await expect(redeemTx).to.changeTokenBalance(stCORE, user, shares).then(delayRpcRequest);
    await expect(redeemTx).to.changeTokenBalance(stCORE, Account, -shares).then(delayRpcRequest);
  });
});
