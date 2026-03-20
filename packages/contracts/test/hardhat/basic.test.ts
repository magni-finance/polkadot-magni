import { ZeroAddress, getBigInt, parseUnits } from 'ethers';

import { expect } from 'chai';

import { TestContextType, deploy__hardhat, loadTestContext__hardhat } from '@test/hardhat/deploy';
import { skipIfNotNetwork } from '@test/utils';

describe('Hardhat: deploy', function () {
  let context: TestContextType;

  beforeEach('deploy contracts', async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    const deployed = await deploy__hardhat({ disableLog: true, disableTracer: true });
    if (!deployed) this.skip();
    context = await loadTestContext__hardhat();
  });

  it('check deployment', async function () {
    const {
      contracts: {
        // common
        AccountFactory,
        Registry,
        MagniToken__mBTC,
        MagniToken__mCORE,
        MagniToken__mKAIA,
        CallWhitelist,
        MockSmartChefStrategy__BTC_USDC,
        SmartChefAdapter__BTC_USDC,
        SmartChefCauldron__BTC_USDC,
        MockSmartChefStrategy__BTC_WETH,
        SmartChefAdapter__BTC_WETH,
        SmartChefCauldron__BTC_WETH,
        MockERC4626Strategy__BTC,
        ERC4626Adapter__BTC,
        ERC4626Cauldron__BTC,
        MockERC4626Strategy__WETH,
        ERC4626Adapter__WETH,
        ERC4626Cauldron__WETH,
        SimpleAdapter__LBTC,
        SimpleCauldron__LBTC,
        SimpleAdapter__wstETH,
        SimpleCauldron__wstETH,
        SimpleAdapter__lstBTC,
        SimpleCauldron__lstBTC,
        // stCORE
        STCoreAdapterStorage,
        MockSTCoreAdapter,
        SimpleCauldron__stCORE,
        // KAIA
        SimpleAdapter__wgcKAIA,
        SimpleCauldron__wgcKAIA,
        STKAIAAdapterStorage,
        STKAIAAdapter,
        SimpleCauldron__stKAIA,
        // mock tokens
        MockLBTC,
        MockwstETH,
        MocklstBTC,
        MockstCORE,
        MockwgcKAIA,
        MockWKAIA,
        MockWCORE,
        MockstKAIA,
        // price oracles
        MockPriceOracle__WETH_USD,
        MockPriceOracle__DAI_USD,
        MockPriceOracle__USDC_USD,
        MockPriceOracle__BTC_USD,
        MockPriceOracle__WCORE_USD,
        MockPriceOracle__WKAIA_USD,
        MockPriceOracle__mBTC_USD,
        MockPriceOracle2__mBTC_USDC,
        MockPriceOracle2__mBTC_BTC,
        MockPriceOracle2__mBTC_WETH,
        MockPriceOracle2__mBTC_LBTC,
        MockPriceOracle2__mCORE_stCORE,
        MockPriceOracle2__mBTC_wstETH,
        MockPriceOracle2__mBTC_lstBTC,

        STKAIAPriceOracle,

        MockPriceOracle2__mKAIA_wgcKAIA,
      },
    } = context;

    // 1. Check core contracts are deployed
    expect(AccountFactory).to.not.equal(ZeroAddress);
    expect(Registry).to.not.equal(ZeroAddress);
    expect(MagniToken__mBTC).to.not.equal(ZeroAddress);
    expect(MagniToken__mKAIA).to.not.equal(ZeroAddress);
    expect(CallWhitelist).to.not.equal(ZeroAddress);

    // 2. Check AccountFactory references
    expect(await AccountFactory.registry()).to.equal(Registry);

    // 3. Check Registry relationships for SmartChef BTC_USDC
    expect(await Registry.isCauldron(SmartChefCauldron__BTC_USDC)).to.be.true;
    expect(await Registry.isAdapter(SmartChefAdapter__BTC_USDC)).to.be.true;
    expect(await Registry.adapterToCauldron(SmartChefAdapter__BTC_USDC)).to.equal(SmartChefCauldron__BTC_USDC);

    // 4. Check Registry relationships for SmartChef BTC_WETH
    expect(await Registry.isCauldron(SmartChefCauldron__BTC_WETH)).to.be.true;
    expect(await Registry.isAdapter(SmartChefAdapter__BTC_WETH)).to.be.true;
    expect(await Registry.adapterToCauldron(SmartChefAdapter__BTC_WETH)).to.equal(SmartChefCauldron__BTC_WETH);

    // 5. Check Registry relationships for ERC4626 BTC
    expect(await Registry.isCauldron(ERC4626Cauldron__BTC)).to.be.true;
    expect(await Registry.isAdapter(ERC4626Adapter__BTC)).to.be.true;
    expect(await Registry.adapterToCauldron(ERC4626Adapter__BTC)).to.equal(ERC4626Cauldron__BTC);

    // 6. Check Registry relationships for ERC4626 WETH
    expect(await Registry.isCauldron(ERC4626Cauldron__WETH)).to.be.true;
    expect(await Registry.isAdapter(ERC4626Adapter__WETH)).to.be.true;
    expect(await Registry.adapterToCauldron(ERC4626Adapter__WETH)).to.equal(ERC4626Cauldron__WETH);

    // 7. Check Registry relationships for Simple LBTC
    expect(await Registry.isCauldron(SimpleCauldron__LBTC)).to.be.true;
    expect(await Registry.isAdapter(SimpleAdapter__LBTC)).to.be.true;
    expect(await Registry.adapterToCauldron(SimpleAdapter__LBTC)).to.equal(SimpleCauldron__LBTC);

    // 8. Check Registry relationships for Simple wstETH
    expect(await Registry.isCauldron(SimpleCauldron__wstETH)).to.be.true;
    expect(await Registry.isAdapter(SimpleAdapter__wstETH)).to.be.true;
    expect(await Registry.adapterToCauldron(SimpleAdapter__wstETH)).to.equal(SimpleCauldron__wstETH);

    // 9. Check Registry relationships for Simple lstBTC
    expect(await Registry.isCauldron(SimpleCauldron__lstBTC)).to.be.true;
    expect(await Registry.isAdapter(SimpleAdapter__lstBTC)).to.be.true;
    expect(await Registry.adapterToCauldron(SimpleAdapter__lstBTC)).to.equal(SimpleCauldron__lstBTC);

    // 10. Check Registry relationships for stCORE
    expect(await Registry.isCauldron(SimpleCauldron__stCORE)).to.be.true;
    expect(await Registry.isAdapter(MockSTCoreAdapter)).to.be.true;
    expect(await Registry.adapterToCauldron(MockSTCoreAdapter)).to.equal(SimpleCauldron__stCORE);

    // 11. Check Registry relationships for wgcKAIA
    expect(await Registry.isCauldron(SimpleCauldron__wgcKAIA)).to.be.true;
    expect(await Registry.isAdapter(SimpleAdapter__wgcKAIA)).to.be.true;
    expect(await Registry.adapterToCauldron(SimpleAdapter__wgcKAIA)).to.equal(SimpleCauldron__wgcKAIA);

    // 12. Check Registry relationships for stKAIA
    expect(await Registry.isCauldron(SimpleCauldron__stKAIA)).to.be.true;
    expect(await Registry.isAdapter(STKAIAAdapter)).to.be.true;
    expect(await Registry.adapterToCauldron(STKAIAAdapter)).to.equal(SimpleCauldron__stKAIA);

    // 13. Check Cauldron adapter references
    expect(await SmartChefCauldron__BTC_USDC.adapter()).to.equal(SmartChefAdapter__BTC_USDC);
    expect(await SmartChefCauldron__BTC_WETH.adapter()).to.equal(SmartChefAdapter__BTC_WETH);
    expect(await ERC4626Cauldron__BTC.adapter()).to.equal(ERC4626Adapter__BTC);
    expect(await ERC4626Cauldron__WETH.adapter()).to.equal(ERC4626Adapter__WETH);
    expect(await SimpleCauldron__LBTC.adapter()).to.equal(SimpleAdapter__LBTC);
    expect(await SimpleCauldron__wstETH.adapter()).to.equal(SimpleAdapter__wstETH);
    expect(await SimpleCauldron__lstBTC.adapter()).to.equal(SimpleAdapter__lstBTC);
    expect(await SimpleCauldron__stCORE.adapter()).to.equal(MockSTCoreAdapter);
    expect(await SimpleCauldron__wgcKAIA.adapter()).to.equal(SimpleAdapter__wgcKAIA);
    expect(await SimpleCauldron__stKAIA.adapter()).to.equal(STKAIAAdapter);

    // 14. Check Cauldron strategy references
    expect(await SmartChefCauldron__BTC_USDC.strategy()).to.equal(MockSmartChefStrategy__BTC_USDC);
    expect(await SmartChefCauldron__BTC_WETH.strategy()).to.equal(MockSmartChefStrategy__BTC_WETH);
    expect(await ERC4626Cauldron__BTC.strategy()).to.equal(MockERC4626Strategy__BTC);
    expect(await ERC4626Cauldron__WETH.strategy()).to.equal(MockERC4626Strategy__WETH);
    expect(await SimpleCauldron__LBTC.strategy()).to.equal(MockLBTC);
    expect(await SimpleCauldron__wstETH.strategy()).to.equal(MockwstETH);
    expect(await SimpleCauldron__lstBTC.strategy()).to.equal(MocklstBTC);
    expect(await SimpleCauldron__stCORE.strategy()).to.equal(MockstCORE);
    expect(await SimpleCauldron__wgcKAIA.strategy()).to.equal(MockwgcKAIA);
    expect(await SimpleCauldron__stKAIA.strategy()).to.equal(MockstKAIA);

    // 15. Check all Cauldrons reference MagniToken as the debt token
    expect(await SmartChefCauldron__BTC_USDC.mToken()).to.equal(MagniToken__mBTC);
    expect(await SmartChefCauldron__BTC_WETH.mToken()).to.equal(MagniToken__mBTC);
    expect(await ERC4626Cauldron__BTC.mToken()).to.equal(MagniToken__mBTC);
    expect(await ERC4626Cauldron__WETH.mToken()).to.equal(MagniToken__mBTC);
    expect(await SimpleCauldron__LBTC.mToken()).to.equal(MagniToken__mBTC);
    expect(await SimpleCauldron__wstETH.mToken()).to.equal(MagniToken__mBTC);
    expect(await SimpleCauldron__lstBTC.mToken()).to.equal(MagniToken__mBTC);
    expect(await SimpleCauldron__stCORE.mToken()).to.equal(MagniToken__mCORE);
    expect(await SimpleCauldron__wgcKAIA.mToken()).to.equal(MagniToken__mKAIA);
    expect(await SimpleCauldron__stKAIA.mToken()).to.equal(MagniToken__mKAIA);

    // 16. Check price oracles
    expect((await MockPriceOracle__WETH_USD.get('0x'))[1]).to.be.closeTo(parseUnits('2000.0', 18), parseUnits('200.0', 18));
    expect((await MockPriceOracle__DAI_USD.get('0x'))[1]).to.be.closeTo(parseUnits('1.0', 18), parseUnits('0.1', 18));
    expect((await MockPriceOracle__USDC_USD.get('0x'))[1]).to.be.closeTo(parseUnits('1.0', 18), parseUnits('0.1', 18));
    expect((await MockPriceOracle__BTC_USD.get('0x'))[1]).to.be.closeTo(parseUnits('100000.0', 18), parseUnits('10000.0', 18));
    expect((await MockPriceOracle__mBTC_USD.get('0x'))[1]).to.be.closeTo(parseUnits('100000.0', 18), parseUnits('10000.0', 18));
    expect((await MockPriceOracle__WKAIA_USD.get('0x'))[1]).to.be.closeTo(parseUnits('0.15', 18), parseUnits('0.15', 18));

    expect((await MockPriceOracle2__mBTC_USDC.get('0x'))[1]).to.be.closeTo(parseUnits('100000.0', 18 - 8 + 6), parseUnits('10000.0', 18 - 8 + 6));
    expect((await MockPriceOracle2__mBTC_BTC.get('0x'))[1]).to.be.closeTo(parseUnits('1.0', 18), parseUnits('0.1', 18));
    expect((await MockPriceOracle2__mBTC_WETH.get('0x'))[1]).to.be.closeTo(parseUnits('50.0', 18 - 8 + 18), parseUnits('5.0', 18 - 8 + 18));
    expect((await MockPriceOracle2__mBTC_LBTC.get('0x'))[1]).to.be.closeTo(parseUnits('1.0', 18), parseUnits('0.1', 18));
    expect((await MockPriceOracle2__mBTC_wstETH.get('0x'))[1]).to.be.closeTo(parseUnits('50.0', 18 - 8 + 18), parseUnits('5.0', 18 - 8 + 18));
    expect((await MockPriceOracle2__mBTC_lstBTC.get('0x'))[1]).to.be.closeTo(parseUnits('1.0', 18), parseUnits('0.1', 18));

    // coredao
    expect((await MockPriceOracle__WCORE_USD.get('0x'))[1]).to.be.closeTo(parseUnits('0.5', 18), parseUnits('0.01', 18));
    expect((await MockPriceOracle2__mCORE_stCORE.get('0x'))[1]).to.be.closeTo(parseUnits('0.833', 18), parseUnits('0.001', 18));

    // kaia
    expect((await MockPriceOracle__WKAIA_USD.get('0x'))[1]).to.be.closeTo(parseUnits('0.15', 18), parseUnits('0.05', 18));

    // kaia - lair finance
    expect((await STKAIAPriceOracle.get('0x'))[1]).to.be.closeTo(parseUnits('0.869', 18), parseUnits('0.01', 18));

    // kaia - swapscanner
    expect((await MockPriceOracle2__mKAIA_wgcKAIA.get('0x'))[1]).to.be.closeTo(parseUnits('0.99', 18), parseUnits('0.01', 18));
  });
});
