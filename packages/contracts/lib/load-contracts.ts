// placeholder is replaced by packages/contracts/export.ts
import hre from 'hardhat';

import { getContractAddress } from './address-book';

export async function loadContracts() {
  if (hre.network.name === 'hardhat' || hre.network.name === 'localhost') {
    return loadContracts__hardhat();
  } else {
    throw new Error(`Unsupported network: ${hre.network.name}`);
  }
}

export async function loadContracts__hardhat() {
  return {
    // PLACEHOLDER::loadContracts::hardhat
    MockWETH: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockWETH")), // prettier-ignore
    MockDAI: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockDAI")), // prettier-ignore
    MockUSDC: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockUSDC")), // prettier-ignore
    MockBTC: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockBTC")), // prettier-ignore
    MockWCORE: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockWCORE")), // prettier-ignore
    MockWKAIA: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockWKAIA")), // prettier-ignore
    MockLBTC: await hre.ethers.getContractAt("MockLST", getContractAddress("MockLBTC")), // prettier-ignore
    MockwstETH: await hre.ethers.getContractAt("MockLST", getContractAddress("MockwstETH")), // prettier-ignore
    MocklstBTC: await hre.ethers.getContractAt("MockLST", getContractAddress("MocklstBTC")), // prettier-ignore
    MockstCORE: await hre.ethers.getContractAt("STCore", getContractAddress("MockstCORE")), // prettier-ignore
    MockEarn: await hre.ethers.getContractAt("MockEarn", getContractAddress("MockEarn")), // prettier-ignore
    MockstKAIA: await hre.ethers.getContractAt("MockstKAIA", getContractAddress("MockstKAIA")), // prettier-ignore
    MockgcKAIA: await hre.ethers.getContractAt("MockERC20", getContractAddress("MockgcKAIA")), // prettier-ignore
    MockwgcKAIA: await hre.ethers.getContractAt("MockLST", getContractAddress("MockwgcKAIA")), // prettier-ignore
    MockbfBTC: await hre.ethers.getContractAt("MockLST", getContractAddress("MockbfBTC")), // prettier-ignore
    ProxyAdmin: await hre.ethers.getContractAt("ProxyAdmin", getContractAddress("ProxyAdmin")), // prettier-ignore
    Account: await hre.ethers.getContractAt("Account", getContractAddress("Account")), // prettier-ignore
    AccountFactory: await hre.ethers.getContractAt("AccountFactory", getContractAddress("AccountFactory")), // prettier-ignore
    Registry: await hre.ethers.getContractAt("Registry", getContractAddress("Registry")), // prettier-ignore
    CallWhitelist: await hre.ethers.getContractAt("CallWhitelist", getContractAddress("CallWhitelist")), // prettier-ignore
    MagniToken__mBTC: await hre.ethers.getContractAt("MagniToken", getContractAddress("MagniToken__mBTC")), // prettier-ignore
    MagniToken__mCORE: await hre.ethers.getContractAt("MagniToken", getContractAddress("MagniToken__mCORE")), // prettier-ignore
    MagniToken__mKAIA: await hre.ethers.getContractAt("MagniToken", getContractAddress("MagniToken__mKAIA")), // prettier-ignore
    MockPriceOracle__WETH_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__WETH_USD")), // prettier-ignore
    MockPriceOracle__DAI_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__DAI_USD")), // prettier-ignore
    MockPriceOracle__USDC_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__USDC_USD")), // prettier-ignore
    MockPriceOracle__BTC_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__BTC_USD")), // prettier-ignore
    MockPriceOracle__WCORE_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__WCORE_USD")), // prettier-ignore
    MockPriceOracle__WKAIA_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__WKAIA_USD")), // prettier-ignore
    MockPriceOracle__mBTC_USD: await hre.ethers.getContractAt("MockPriceOracle", getContractAddress("MockPriceOracle__mBTC_USD")), // prettier-ignore
    MockPriceOracle2__mBTC_USDC: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_USDC")), // prettier-ignore
    MockPriceOracle2__mBTC_BTC: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_BTC")), // prettier-ignore
    MockPriceOracle2__mBTC_WETH: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_WETH")), // prettier-ignore
    MockPriceOracle2__mBTC_LBTC: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_LBTC")), // prettier-ignore
    MockPriceOracle2__mBTC_wstETH: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_wstETH")), // prettier-ignore
    MockPriceOracle2__mBTC_lstBTC: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_lstBTC")), // prettier-ignore
    STCorePriceOracle: await hre.ethers.getContractAt("STCorePriceOracle", getContractAddress("STCorePriceOracle")), // prettier-ignore
    MockPriceOracle2__mCORE_stCORE: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mCORE_stCORE")), // prettier-ignore
    STKAIAPriceOracle: await hre.ethers.getContractAt("STKAIAPriceOracle", getContractAddress("STKAIAPriceOracle")), // prettier-ignore
    MockPriceOracle2__mKAIA_wgcKAIA: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mKAIA_wgcKAIA")), // prettier-ignore
    MockPriceOracle2__mBTC_bfBTC: await hre.ethers.getContractAt("MockPriceOracle2", getContractAddress("MockPriceOracle2__mBTC_bfBTC")), // prettier-ignore
    MockSmartChefStrategy__BTC_USDC: await hre.ethers.getContractAt("MockSmartChefStrategy", getContractAddress("MockSmartChefStrategy__BTC_USDC")), // prettier-ignore
    SmartChefAdapter__BTC_USDC: await hre.ethers.getContractAt("SmartChefAdapter", getContractAddress("SmartChefAdapter__BTC_USDC")), // prettier-ignore
    SmartChefCauldron__BTC_USDC: await hre.ethers.getContractAt("SmartChefCauldron", getContractAddress("SmartChefCauldron__BTC_USDC")), // prettier-ignore
    MockSmartChefStrategy__BTC_WETH: await hre.ethers.getContractAt("MockSmartChefStrategy", getContractAddress("MockSmartChefStrategy__BTC_WETH")), // prettier-ignore
    SmartChefAdapter__BTC_WETH: await hre.ethers.getContractAt("SmartChefAdapter", getContractAddress("SmartChefAdapter__BTC_WETH")), // prettier-ignore
    SmartChefCauldron__BTC_WETH: await hre.ethers.getContractAt("SmartChefCauldron", getContractAddress("SmartChefCauldron__BTC_WETH")), // prettier-ignore
    MockERC4626Strategy__BTC: await hre.ethers.getContractAt("MockERC4626Strategy", getContractAddress("MockERC4626Strategy__BTC")), // prettier-ignore
    ERC4626Adapter__BTC: await hre.ethers.getContractAt("ERC4626Adapter", getContractAddress("ERC4626Adapter__BTC")), // prettier-ignore
    ERC4626Cauldron__BTC: await hre.ethers.getContractAt("ERC4626Cauldron", getContractAddress("ERC4626Cauldron__BTC")), // prettier-ignore
    MockERC4626Strategy__WETH: await hre.ethers.getContractAt("MockERC4626Strategy", getContractAddress("MockERC4626Strategy__WETH")), // prettier-ignore
    ERC4626Adapter__WETH: await hre.ethers.getContractAt("ERC4626Adapter", getContractAddress("ERC4626Adapter__WETH")), // prettier-ignore
    ERC4626Cauldron__WETH: await hre.ethers.getContractAt("ERC4626Cauldron", getContractAddress("ERC4626Cauldron__WETH")), // prettier-ignore
    SimpleAdapter__LBTC: await hre.ethers.getContractAt("SimpleAdapter", getContractAddress("SimpleAdapter__LBTC")), // prettier-ignore
    SimpleCauldron__LBTC: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__LBTC")), // prettier-ignore
    SimpleAdapter__wstETH: await hre.ethers.getContractAt("SimpleAdapter", getContractAddress("SimpleAdapter__wstETH")), // prettier-ignore
    SimpleCauldron__wstETH: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__wstETH")), // prettier-ignore
    SimpleAdapter__lstBTC: await hre.ethers.getContractAt("SimpleAdapter", getContractAddress("SimpleAdapter__lstBTC")), // prettier-ignore
    SimpleCauldron__lstBTC: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__lstBTC")), // prettier-ignore
    STCoreAdapterStorage: await hre.ethers.getContractAt("STCoreAdapterStorage", getContractAddress("STCoreAdapterStorage")), // prettier-ignore
    MockSTCoreAdapter: await hre.ethers.getContractAt("MockSTCoreAdapter", getContractAddress("MockSTCoreAdapter")), // prettier-ignore
    SimpleCauldron__stCORE: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__stCORE")), // prettier-ignore
    STKAIAAdapterStorage: await hre.ethers.getContractAt("STKAIAAdapterStorage", getContractAddress("STKAIAAdapterStorage")), // prettier-ignore
    STKAIAAdapter: await hre.ethers.getContractAt("STKAIAAdapter", getContractAddress("STKAIAAdapter")), // prettier-ignore
    SimpleCauldron__stKAIA: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__stKAIA")), // prettier-ignore
    SimpleAdapter__wgcKAIA: await hre.ethers.getContractAt("SimpleAdapter", getContractAddress("SimpleAdapter__wgcKAIA")), // prettier-ignore
    SimpleCauldron__wgcKAIA: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__wgcKAIA")), // prettier-ignore
    SimpleAdapter__bfBTC: await hre.ethers.getContractAt("SimpleAdapter", getContractAddress("SimpleAdapter__bfBTC")), // prettier-ignore
    SimpleCauldron__bfBTC: await hre.ethers.getContractAt("SimpleCauldron", getContractAddress("SimpleCauldron__bfBTC")), // prettier-ignore

    // PLACEHOLDER::loadContracts::hardhat
  };
}
