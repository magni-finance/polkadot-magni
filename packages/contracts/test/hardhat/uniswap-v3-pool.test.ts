import { ethers } from 'hardhat';

import { BigNumberish, getBigInt, parseEther, parseUnits } from 'ethers';

import { expect } from 'chai';

import { parseBTC, parseUSDC } from '@IHB1-Foundation/magni-common';
import { main as _000 } from '@deploy/hardhat/000-basic-mocks';
import { deployUniswap, getUniswapAddress } from '@deploy/uniswap/deploy';
import { getContractAddress, getNamedSigner } from '@lib';
import { loadFixture } from '@nomicfoundation/hardhat-network-helpers';
import { skipIfNotNetwork } from '@test/utils';
import { NonfungiblePositionManager__factory, UniswapV3Factory__factory } from '@typechain-types';

async function initialDeploy() {
  await _000();

  await deployUniswap(getContractAddress('MockWETH'));

  const NonfungiblePositionManager = await ethers.getContractAt('NonfungiblePositionManager', getUniswapAddress('nonfungibleTokenPositionManager'));

  return { NonfungiblePositionManager };
}

// Helper function to calculate square root for BigInt
function sqrt(value: bigint): bigint {
  if (value < 0n) {
    throw new Error('Square root of negative numbers is not supported');
  }
  if (value < 2n) return value;

  let x = value;
  let y = (x + 1n) / 2n;

  while (y < x) {
    x = y;
    y = (x + value / x) / 2n;
  }

  return x;
}

// Helper function to calculate sqrtPriceX96 from token amounts
function calculateSqrtPriceX96(token0Amount: bigint, token1Amount: bigint): bigint {
  const Q96 = 2n ** 96n;
  const priceRatio = (token1Amount * Q96 * Q96) / token0Amount;
  return sqrt(priceRatio);
}

function calculatePriceFromSqrtPriceX96(sqrtPriceX96: bigint, token0Decimals: BigNumberish, token1Decimals: BigNumberish): number {
  const precision0 = 10n ** getBigInt(token0Decimals);
  const precision1 = 10n ** getBigInt(token1Decimals);

  const Q96 = 2n ** 96n;
  const priceRatioX192 = sqrtPriceX96 * sqrtPriceX96;
  const price = (priceRatioX192 * precision1) / (Q96 * Q96 * precision0);
  return Number(price);
}

function calculateTokenAmountsToAchievePrice(
  poolBalance0: bigint,
  poolBalance1: bigint,
  targetBalance0: bigint,
  targetBalance1: bigint,
): {
  amount0: bigint;
  amount1: bigint;
} {
  if (poolBalance0 === 0n || poolBalance1 === 0n) {
    return {
      amount0: targetBalance0,
      amount1: targetBalance1,
    };
  }

  if (targetBalance0 * poolBalance1 > targetBalance1 * poolBalance0) {
    // Need more of token0
    const requiredToken0 = (targetBalance1 * poolBalance0) / poolBalance1;
    return {
      amount0: requiredToken0 > targetBalance0 ? requiredToken0 - targetBalance0 : 0n,
      amount1: 0n,
    };
  }
  // Need more of token1
  const requiredToken1 = (targetBalance0 * poolBalance1) / poolBalance0;
  return {
    amount0: 0n,
    amount1: requiredToken1 > targetBalance1 ? requiredToken1 - targetBalance1 : 0n,
  };
}

// Helper function to add liquidity to a Uniswap V3 pool
async function addLiquidityToPool(tokenAAddress: string, tokenBAddress: string, tokenAAmount: bigint, tokenBAmount: bigint, fee: bigint = 3000n) {
  // Get contracts
  const deployer = await getNamedSigner('deployer');
  const v3Factory = UniswapV3Factory__factory.connect(getUniswapAddress('v3CoreFactory'), ethers.provider).connect(deployer);
  const nonfungiblePositionManager = NonfungiblePositionManager__factory.connect(getUniswapAddress('nonfungibleTokenPositionManager'), ethers.provider).connect(
    deployer,
  );

  // Sort tokens by address
  const [token0Address, token1Address] =
    tokenAAddress.toLowerCase() < tokenBAddress.toLowerCase() ? [tokenAAddress, tokenBAddress] : [tokenBAddress, tokenAAddress];
  const [token0Amount, token1Amount] = tokenAAddress.toLowerCase() < tokenBAddress.toLowerCase() ? [tokenAAmount, tokenBAmount] : [tokenBAmount, tokenAAmount];
  const sqrtPriceX96 = calculateSqrtPriceX96(token0Amount, token1Amount);

  // 1. Create pool and initialize if it doesn't exist
  if ((await v3Factory.getPool(token0Address, token1Address, fee)) === ethers.ZeroAddress) {
    await v3Factory.createPool(token0Address, token1Address, fee);

    // 2. Initialize pool with calculated price
    const poolAddress = await v3Factory.getPool(token0Address, token1Address, fee);
    const poolContract = await ethers.getContractAt('IUniswapV3Pool', poolAddress);

    await poolContract.connect(deployer).initialize(sqrtPriceX96);
  }

  const poolAddress = await v3Factory.getPool(token0Address, token1Address, fee);
  const poolContract = await ethers.getContractAt('IUniswapV3Pool', poolAddress);

  // 3. Mint tokens to deployer if needed
  const token0Contract = await ethers.getContractAt('MockERC20', token0Address);
  const token1Contract = await ethers.getContractAt('MockERC20', token1Address);

  const deployer0Balance = await token0Contract.balanceOf(deployer.address);
  if (deployer0Balance < token0Amount) {
    await token0Contract.connect(deployer).mint(deployer.address, token0Amount - deployer0Balance);
  }

  const deployer1Balance = await token1Contract.balanceOf(deployer.address);
  if (deployer1Balance < token1Amount) {
    await token1Contract.connect(deployer).mint(deployer.address, token1Amount - deployer1Balance);
  }

  // 4. Approve tokens to NonfungiblePositionManager
  await token0Contract.connect(deployer).approve(nonfungiblePositionManager, token0Amount);
  await token1Contract.connect(deployer).approve(nonfungiblePositionManager, token1Amount);

  // 5. Use full tick range for maximum liquidity
  const tickSpacing = 60n; // For 3000 fee tier
  const MIN_TICK = -887272n;
  const MAX_TICK = 887272n;
  const tickLower = (MIN_TICK / tickSpacing) * tickSpacing;
  const tickUpper = (MAX_TICK / tickSpacing) * tickSpacing;

  // Add liquidity
  await nonfungiblePositionManager.connect(deployer).mint({
    token0: token0Address,
    token1: token1Address,
    fee,
    tickLower,
    tickUpper,
    amount0Desired: token0Amount,
    amount1Desired: token1Amount,
    amount0Min: 0n,
    amount1Min: 0n,
    recipient: deployer.address,
    deadline: Math.floor(Date.now() / 1000) + 60 * 10, // +10 minutes
  });

  // Return pool info for verification
  const poolToken0Balance = await token0Contract.balanceOf(poolAddress);
  const poolToken1Balance = await token1Contract.balanceOf(poolAddress);
  const slot0 = await poolContract.slot0();

  return {
    poolAddress,
    token0Address,
    token1Address,
    token0Amount,
    token1Amount,
    poolToken0Balance,
    poolToken1Balance,
    token0Decimals: await token0Contract.decimals(),
    token1Decimals: await token1Contract.decimals(),
    slot0,
  };
}

// We skip this test because of conflict with other tests using hardhat network.
// Instead, use `.only` for this test when needed.
describe.skip('Hardhat: Uniswap V3 Pool Tests', function () {
  beforeEach('deploy contracts', async function () {
    skipIfNotNetwork.call(this, 'hardhat');

    await loadFixture(initialDeploy);
  });

  it('MockwstETH-MockBTC', async function () {
    const wstETHAddress = getContractAddress('MockwstETH');
    const BTCAddress = getContractAddress('MockBTC');

    // Use amounts adjusted for Uniswap V3 rounding
    const wstETHAmount = parseEther('100') + 199998n; // Add buffer for rounding
    const BTCAmount = parseBTC('100');

    const result = await addLiquidityToPool(wstETHAddress, BTCAddress, wstETHAmount, BTCAmount);

    console.log(`Pool ${result.token0Address}-${result.token1Address} created at ${result.poolAddress}`);
    console.log(`  token0: ${ethers.formatUnits(result.token0Amount, result.token0Decimals)}`);
    console.log(`  token1: ${ethers.formatUnits(result.token1Amount, result.token1Decimals)}`);
    console.log(`  pool token0 balance: ${ethers.formatUnits(result.poolToken0Balance, result.token0Decimals)}`);
    console.log(`  pool token1 balance: ${ethers.formatUnits(result.poolToken1Balance, result.token1Decimals)}`);

    // Allow 0.1% tolerance for rounding errors
    expect(result.poolToken0Balance).to.be.closeTo(result.token0Amount, result.token0Amount / 1000n);
    expect(result.poolToken1Balance).to.be.closeTo(result.token1Amount, result.token1Amount / 1000n);

    const newWstETHAmount = parseEther('50') + 99999n; // Add buffer for rounding
    const newBTCAmount = parseBTC('50');

    const newResult = await addLiquidityToPool(wstETHAddress, BTCAddress, newWstETHAmount, newBTCAmount);

    console.log(`Added liquidity to existing pool ${newResult.token0Address}-${newResult.token1Address} at ${newResult.poolAddress}`);
    console.log(`  token0: ${ethers.formatUnits(newResult.token0Amount, newResult.token0Decimals)}`);
    console.log(`  token1: ${ethers.formatUnits(newResult.token1Amount, newResult.token1Decimals)}`);
    console.log(`  pool token0 balance: ${ethers.formatUnits(newResult.poolToken0Balance, newResult.token0Decimals)}`);
    console.log(`  pool token1 balance: ${ethers.formatUnits(newResult.poolToken1Balance, newResult.token1Decimals)}`);
  });

  it('MockBTC-MockDAI', async function () {
    const BTCAddress = getContractAddress('MockBTC');
    const DAIAddress = getContractAddress('MockDAI');

    // 100 BTC = $10,000,000 worth, 10,000,000 DAI
    const BTCAmount = parseBTC('100');
    const DAIAmount = parseUnits('10000000', 18); // 10M DAI

    const result = await addLiquidityToPool(BTCAddress, DAIAddress, BTCAmount, DAIAmount);

    console.log(`Pool ${result.token0Address}-${result.token1Address} created at ${result.poolAddress}`);
    console.log(`  token0: ${ethers.formatUnits(result.token0Amount, result.token0Decimals)}`);
    console.log(`  token1: ${ethers.formatUnits(result.token1Amount, result.token1Decimals)}`);
    console.log(`  pool token0 balance: ${ethers.formatUnits(result.poolToken0Balance, result.token0Decimals)}`);
    console.log(`  pool token1 balance: ${ethers.formatUnits(result.poolToken1Balance, result.token1Decimals)}`);
    console.log(`  initial price: ${calculatePriceFromSqrtPriceX96(result.slot0.sqrtPriceX96, result.token0Decimals, result.token1Decimals)}`);
    // Allow 0.1% tolerance for rounding errors
    expect(result.poolToken0Balance).to.be.closeTo(result.token0Amount, result.token0Amount / 1000n);
    expect(result.poolToken1Balance).to.be.closeTo(result.token1Amount, result.token1Amount / 1000n);

    const newBTCAmount = parseBTC('100');
    const newDAIAmount = parseUnits('0.1', 18); // 5M DAI

    const newResult = await addLiquidityToPool(BTCAddress, DAIAddress, newBTCAmount, newDAIAmount);

    console.log(`Added liquidity to existing pool ${newResult.token0Address}-${newResult.token1Address} at ${newResult.poolAddress}`);
    console.log(`  token0: ${ethers.formatUnits(newResult.token0Amount, newResult.token0Decimals)}`);
    console.log(`  token1: ${ethers.formatUnits(newResult.token1Amount, newResult.token1Decimals)}`);
    console.log(`  pool token0 balance: ${ethers.formatUnits(newResult.poolToken0Balance, newResult.token0Decimals)}`);
    console.log(`  pool token1 balance: ${ethers.formatUnits(newResult.poolToken1Balance, newResult.token1Decimals)}`);
    console.log(`  new price: ${calculatePriceFromSqrtPriceX96(newResult.slot0.sqrtPriceX96, newResult.token0Decimals, newResult.token1Decimals)}`);
  });

  it('MockBTC-MockUSDC', async function () {
    const BTCAddress = getContractAddress('MockBTC');
    const USDCAddress = getContractAddress('MockUSDC');

    // 100 BTC = $10,000,000 worth, 10,000,000 USDC
    const BTCAmount = parseBTC('100');
    const USDCAmount = parseUSDC('10000000'); // 10M USDC (6 decimals)

    const result = await addLiquidityToPool(BTCAddress, USDCAddress, BTCAmount, USDCAmount);

    console.log(`Pool ${result.token0Address}-${result.token1Address} created at ${result.poolAddress}`);
    console.log(`  token0: ${ethers.formatUnits(result.token0Amount, result.token0Decimals)}`);
    console.log(`  token1: ${ethers.formatUnits(result.token1Amount, result.token1Decimals)}`);
    console.log(`  pool token0 balance: ${ethers.formatUnits(result.poolToken0Balance, result.token0Decimals)}`);
    console.log(`  pool token1 balance: ${ethers.formatUnits(result.poolToken1Balance, result.token1Decimals)}`);

    // Allow 0.1% tolerance for rounding errors
    expect(result.poolToken0Balance).to.be.closeTo(result.token0Amount, result.token0Amount / 1000n);
    expect(result.poolToken1Balance).to.be.closeTo(result.token1Amount, result.token1Amount / 1000n);
  });

  it('MockBTC-MockLBTC', async function () {
    const BTCAddress = getContractAddress('MockBTC');
    const LBTCAddress = getContractAddress('MockLBTC');

    // 100 BTC to 99.5 LBTC (slight price difference)
    const BTCAmount = parseBTC('100');
    const LBTCAmount = parseBTC('99.5');

    const result = await addLiquidityToPool(BTCAddress, LBTCAddress, BTCAmount, LBTCAmount);

    console.log(`Pool ${result.token0Address}-${result.token1Address} created at ${result.poolAddress}`);
    console.log(`  token0: ${ethers.formatUnits(result.token0Amount, result.token0Decimals)}`);
    console.log(`  token1: ${ethers.formatUnits(result.token1Amount, result.token1Decimals)}`);
    console.log(`  pool token0 balance: ${ethers.formatUnits(result.poolToken0Balance, result.token0Decimals)}`);
    console.log(`  pool token1 balance: ${ethers.formatUnits(result.poolToken1Balance, result.token1Decimals)}`);

    // Allow 0.1% tolerance for rounding errors
    expect(result.poolToken0Balance).to.be.closeTo(result.token0Amount, result.token0Amount / 1000n);
    expect(result.poolToken1Balance).to.be.closeTo(result.token1Amount, result.token1Amount / 1000n);
  });
});
