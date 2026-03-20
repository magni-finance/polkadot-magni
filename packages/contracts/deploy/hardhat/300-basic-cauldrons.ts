import hre from 'hardhat';

import { parseUnits } from 'ethers';

import { deployERC4626Adapter } from '@deploy/common/instances/erc4626/ERC4626Adapter';
import { DeployArguments as ERC4626CauldronDeployArguments, deployERC4626Cauldron } from '@deploy/common/instances/erc4626/ERC4626Cauldron';
import { DeployArguments as MockERC4626StrategyDeployArguments, deployMockERC4626Strategy } from '@deploy/common/instances/erc4626/MockERC4626Strategy';
import { deploySimpleAdapter } from '@deploy/common/instances/simple/SimpleAdapter';
import { DeployArguments as SimpleCauldronDeployArguments, deploySimpleCauldron } from '@deploy/common/instances/simple/SimpleCauldron';
import {
  DeployArguments as MockSmartChefStrategyDeployArguments,
  deployMockSmartChefStrategy,
} from '@deploy/common/instances/smart-chef/MockSmartChefStrategy';
import { deploySmartChefAdapter } from '@deploy/common/instances/smart-chef/SmartChefAdapter';
import { DeployArguments as SmartChefCauldronDeployArguments, deploySmartChefCauldron } from '@deploy/common/instances/smart-chef/SmartChefCauldron';
import { Registry__updateCauldron } from '@deploy/common/registry/Registry';
import { getContractAddress, getEOAAddress, getNamedSigner, waitTxWithoutLogging } from '@lib';

export async function main() {
  const mockDeployer = await getNamedSigner('mockDeployer');
  const deployer = await getNamedSigner('deployer');

  // 1. deploy {MockSmartChefStrategy, SmartChefCauldron}
  const MockSmartChefParamss: {
    strategyParams: MockSmartChefStrategyDeployArguments;
    cauldronParams: Omit<SmartChefCauldronDeployArguments, 'strategy' | 'adapter'>;
    rewardMintAmountToStrategy: bigint;
  }[] = [
    // staking: MockBTC / reward: MockUSDC
    {
      strategyParams: {
        suffix: `BTC_USDC`,
        stakedToken: getContractAddress('MockBTC'),
        rewardToken: getContractAddress('MockUSDC'),
        rewardPerBlock: parseUnits('1', 6),
        startBlock: 1,
        bonusEndBlock: 0,
        poolLimitPerUser: 0,
      },
      cauldronParams: {
        suffix: `BTC_USDC`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_BTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500', // 1.005%
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
      rewardMintAmountToStrategy: parseUnits('100000', 6),
    },
    // staking: MockBTC / reward: MockETH
    {
      strategyParams: {
        suffix: `BTC_WETH`,
        stakedToken: getContractAddress('MockBTC'),
        rewardToken: getContractAddress('MockWETH'),
        rewardPerBlock: parseUnits('0.1', 18),
        startBlock: 1,
        bonusEndBlock: 0,
        poolLimitPerUser: 0,
      },
      cauldronParams: {
        suffix: `BTC_WETH`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_BTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
      rewardMintAmountToStrategy: parseUnits('10000', 18),
    },
  ];

  for (const params of MockSmartChefParamss) {
    const s = await deployMockSmartChefStrategy(params.strategyParams, { signer: mockDeployer });
    hre.tracer.nameTags[await s.getAddress()] = `MockSmartChefStrategy_${params.strategyParams.suffix}`;

    const a = await deploySmartChefAdapter(
      { suffix: params.strategyParams.suffix, weth: getContractAddress('MockWETH'), chef: await s.getAddress() },
      { signer: deployer },
    );
    hre.tracer.nameTags[await a.getAddress()] = `SmartChefAdapter_${params.strategyParams.suffix}`;

    const c = await deploySmartChefCauldron.deployImplAndProxyWithInit(
      { ...params.cauldronParams, strategy: await s.getAddress(), adapter: await a.getAddress() },
      { signer: deployer },
    );
    hre.tracer.nameTags[await c.proxy.getAddress()] = `SmartChefCauldron_${params.cauldronParams.suffix}`;

    await Registry__updateCauldron(await c.proxy.getAddress(), true);

    // mint
    const rewardToken = await hre.ethers.getContractAt('MockERC20', params.strategyParams.rewardToken, mockDeployer);
    await waitTxWithoutLogging(await rewardToken.mint(s, params.rewardMintAmountToStrategy));
  }

  // 2. deploy {MockERC4626Strategy, ERC4626Cauldron}
  const MockERC4626Paramss: {
    strategyParams: MockERC4626StrategyDeployArguments;
    cauldronParams: Omit<ERC4626CauldronDeployArguments, 'strategy' | 'adapter'>;
    mintAmountToStrategy: bigint;
  }[] = [
    {
      strategyParams: { suffix: 'BTC', asset: getContractAddress('MockBTC'), name: 'Yield Farming Strategy for MockBTC', symbol: 'yfMockBTC' },
      cauldronParams: {
        suffix: `BTC`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_BTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
      mintAmountToStrategy: 0n,
    },
    {
      strategyParams: { suffix: 'WETH', asset: getContractAddress('MockWETH'), name: 'Yield Farming Strategy for MockWETH', symbol: 'yfMockWETH' },
      cauldronParams: {
        suffix: `WETH`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockWETH'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_WETH'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
      mintAmountToStrategy: 0n,
    },
  ];

  for (const params of MockERC4626Paramss) {
    const s = await deployMockERC4626Strategy(params.strategyParams, { signer: mockDeployer });
    hre.tracer.nameTags[await s.getAddress()] = `MockERC4626Strategy_${params.strategyParams.suffix}`;

    const a = await deployERC4626Adapter(
      {
        suffix: params.strategyParams.suffix,
        weth: getContractAddress('MockWETH'),
        erc4626: s,
      },
      { signer: deployer },
    );
    hre.tracer.nameTags[await a.getAddress()] = `ERC4626Adapter_${params.strategyParams.suffix}`;

    const c = await deployERC4626Cauldron.deployImplAndProxyWithInit(
      { ...params.cauldronParams, strategy: await s.getAddress(), adapter: await a.getAddress() },
      { signer: deployer },
    );
    hre.tracer.nameTags[await c.proxy.getAddress()] = `ERC4626Cauldron_${params.cauldronParams.suffix}`;

    await Registry__updateCauldron(await c.proxy.getAddress(), true);

    // mint
    const asset = await hre.ethers.getContractAt('MockERC20', params.strategyParams.asset, mockDeployer);
    await waitTxWithoutLogging(await asset.mint(s, params.mintAmountToStrategy));
  }

  // 3. deploy {SimpleCauldron}
  const MockSimpleParams: {
    cauldronParams: Omit<SimpleCauldronDeployArguments, 'strategy' | 'adapter'>;
  }[] = [
    {
      cauldronParams: {
        suffix: `LBTC`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockLBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_LBTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
    },
    {
      cauldronParams: {
        suffix: `wstETH`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MockwstETH'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_wstETH'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
    },
    {
      cauldronParams: {
        suffix: `lstBTC`,
        mTokenSymbol: 'mBTC',
        collateral: getContractAddress('MocklstBTC'),
        feeTo: getEOAAddress('gov'),
        oracle: getContractAddress('MockPriceOracle2__mBTC_lstBTC'),
        oracleData: '0x0000000000000000000000000000000000000000',
        INTEREST_PER_SECOND: '317097920',
        LIQUIDATION_MULTIPLIER: '100500',
        COLLATERIZATION_RATE: '98000', // 98%
        BORROW_OPENING_FEE: '0',
      },
    },
  ];

  for (const params of MockSimpleParams) {
    const a = await deploySimpleAdapter(
      {
        suffix: params.cauldronParams.suffix,
        weth: getContractAddress('MockWETH'),
        asset: params.cauldronParams.collateral,
      },
      { signer: deployer },
    );
    hre.tracer.nameTags[await a.getAddress()] = `SimpleAdapter_${params.cauldronParams.suffix}`;

    const c = await deploySimpleCauldron.deployImplAndProxyWithInit({ ...params.cauldronParams, adapter: await a.getAddress() }, { signer: deployer });
    hre.tracer.nameTags[await c.proxy.getAddress()] = `SimpleCauldron_${params.cauldronParams.suffix}`;

    await Registry__updateCauldron(await c.proxy.getAddress(), true);
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
