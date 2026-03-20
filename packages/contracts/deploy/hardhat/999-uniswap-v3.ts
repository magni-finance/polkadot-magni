import hre, { ethers } from 'hardhat';

import { BigNumberish, ContractFactory, ZeroAddress, parseEther, parseUnits } from 'ethers';

import { parseBTC, parseUSDC } from '@IHB1-Foundation/magni-common';
import { MagniToken__mintInitialBalance } from '@deploy/common/token/MagniToken';
import { deployUniswap, getUniswapAddress } from '@deploy/uniswap/deploy';
import { getContractAddress, getNamedSigner, waitAndLogAccumulatedGasUsed } from '@lib';
import { setBalance } from '@nomicfoundation/hardhat-network-helpers';
import { IUniswapV3Pool__factory, NonfungiblePositionManager__factory, UniswapV3Factory__factory } from '@typechain-types';

// eslint-disable-next-line @typescript-eslint/naming-convention
export async function main() {
  const deployer = await getNamedSigner('deployer');

  await deployUniswap(getContractAddress('MockWETH'));

  const mBTCAddress = getContractAddress('MagniToken__mBTC');
  const mCOREAddress = getContractAddress('MagniToken__mCORE');
  const mKAIAAddress = getContractAddress('MagniToken__mKAIA');
  const MockstCOREAddress = getContractAddress('MockstCORE');
  const MockEarn = await ethers.getContractAt('MockEarn', getContractAddress('MockEarn'));
  const MockstKAIAAddress = getContractAddress('MockstKAIA');

  const mint = async (tokenAddress: string, amount: bigint) => {
    if (tokenAddress === mBTCAddress || tokenAddress === mCOREAddress || tokenAddress === mKAIAAddress) {
      return await MagniToken__mintInitialBalance(tokenAddress, deployer.address, amount);
    }

    if (tokenAddress === MockstCOREAddress) {
      return await waitAndLogAccumulatedGasUsed(await MockEarn.connect(deployer)['mint(address,uint256)'](deployer.address, amount), {
        caption: `Mint ${ethers.formatUnits(amount, 18)} MockstCORE to ${deployer.address}`,
      });
    }

    if (tokenAddress === MockstKAIAAddress) {
      const MockstKAIA = await ethers.getContractAt('MockstKAIA', MockstKAIAAddress);
      const assets = await MockstKAIA.getRatioNativeTokenByStakingToken(amount);
      // await setBalance(deployer.address, assets * 10n).catch(console.error);
      await waitAndLogAccumulatedGasUsed(await MockstKAIA.connect(deployer).stake(ZeroAddress, { value: assets }), {
        caption: `Stake ${ethers.formatUnits(assets, 18)} ether to get ${ethers.formatUnits(amount, 18)} MockstKAIA`,
      });
      return;
    }

    const tokenContract = await ethers.getContractAt('MockERC20', tokenAddress);
    await waitAndLogAccumulatedGasUsed(await tokenContract.connect(deployer).mint(deployer.address, amount), {
      caption: `Mint ${ethers.formatUnits(amount, await tokenContract.decimals())} to ${deployer.address}`,
    });
  };

  // create pools
  const poolParams: Array<{ tokenA: string; tokenB: string; fee: bigint; initialTokenAAmount: bigint; initialTokenBAmount: bigint }> = [
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockWETH'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseEther('5000'),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockDAI'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseUnits('10000000', 18),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockUSDC'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseUSDC('10000000'),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockBTC'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseBTC('100'),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockLBTC'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseBTC('99.5'),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockwstETH'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseEther('4600'),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MocklstBTC'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseBTC('99'),
    },
    {
      tokenA: mBTCAddress,
      tokenB: getContractAddress('MockbfBTC'),
      fee: 3000n,
      initialTokenAAmount: parseBTC('100'),
      initialTokenBAmount: parseBTC('94.5'),
    },
    {
      tokenA: mCOREAddress,
      tokenB: getContractAddress('MockstCORE'),
      fee: 3000n,
      initialTokenAAmount: parseEther('20000000'), // worth of 100 BTC, 100 BTC * 100000 BTC/USD / 0.5 CORE/USD
      initialTokenBAmount: parseEther('16666667'), // above value / 1.2 stCORE/CORE
    },
    {
      tokenA: mCOREAddress,
      tokenB: getContractAddress('MockWCORE'),
      fee: 3000n,
      initialTokenAAmount: parseEther('20000000'), // worth of 100 BTC, 100 BTC * 100000 BTC/USD / 0.5 CORE/USD
      initialTokenBAmount: parseEther('20000000'), // same as mCORE
    },

    {
      tokenA: mKAIAAddress,
      tokenB: getContractAddress('MockstKAIA'),
      fee: 3000n,
      initialTokenAAmount: parseEther('66666667'), // worth of 100 BTC, 100 BTC * 100000 BTC/USD / 0.15 KAIA/USD
      initialTokenBAmount: parseEther('57971015'), // above value / 1.15 stKAIA/KAIA
    },
    {
      tokenA: mKAIAAddress,
      tokenB: getContractAddress('MockwgcKAIA'),
      fee: 3000n,
      initialTokenAAmount: parseEther('66666667'), // worth of 100 BTC, 100 BTC * 100000 BTC/USD / 0.15 KAIA/USD
      initialTokenBAmount: parseEther('66006601'), // above value / 1.01 wgcKAIA/KAIA
    },
  ];

  const v3Factory = UniswapV3Factory__factory.connect(getUniswapAddress('v3CoreFactory'), ethers.provider).connect(deployer);
  const nonfungiblePositionManager = NonfungiblePositionManager__factory.connect(getUniswapAddress('nonfungibleTokenPositionManager'), ethers.provider).connect(
    deployer,
  );

  // Create a pool and add initial liquidity if the pool does not exist
  for (const { tokenA, tokenB, fee, initialTokenAAmount, initialTokenBAmount } of poolParams) {
    const tokenASymbol = await (await ethers.getContractAt('MockERC20', tokenA)).symbol();
    const tokenBSymbol = await (await ethers.getContractAt('MockERC20', tokenB)).symbol();

    const isSorted = tokenA.toLowerCase() < tokenB.toLowerCase();
    const [token0, token1] = isSorted ? [tokenA, tokenB] : [tokenB, tokenA];
    const [token0Amount, token1Amount] = isSorted ? [initialTokenAAmount, initialTokenBAmount] : [initialTokenBAmount, initialTokenAAmount];
    const [token0Symbol, token1Symbol] = isSorted ? [tokenASymbol, tokenBSymbol] : [tokenBSymbol, tokenASymbol];

    const token0Contract = await ethers.getContractAt('MockERC20', token0);
    const token1Contract = await ethers.getContractAt('MockERC20', token1);
    const token0Decimals = await token0Contract.decimals();
    const token1Decimals = await token1Contract.decimals();

    let poolAddress = await v3Factory.getPool(tokenA, tokenB, fee);
    if (poolAddress === ZeroAddress) {
      const tx = await v3Factory.createPool(tokenA, tokenB, fee);
      await waitAndLogAccumulatedGasUsed(tx, { caption: `Create UniswapV3 pool ${tokenASymbol} - ${tokenBSymbol} (fee: ${fee})` });
      poolAddress = await v3Factory.getPool(tokenA, tokenB, fee);

      hre.tracer.nameTags[poolAddress] = `UniV3Pool(${token0Symbol}-${token1Symbol}@${fee})`;

      // Calculate sqrtPriceX96 directly
      const sqrtPriceX96 = calculateSqrtPriceX96(token0Amount, token1Amount);
      console.log(`Calculated sqrtPriceX96: ${sqrtPriceX96.toString()}`);

      const poolContract = IUniswapV3Pool__factory.connect(poolAddress, ethers.provider).connect(deployer);
      const tx2 = await poolContract.initialize(sqrtPriceX96);
      // const tx2 = await poolContract.initialize(2n ** 96n);
      await waitAndLogAccumulatedGasUsed(tx2, { caption: `Initialize UniswapV3 pool ${tokenASymbol} - ${tokenBSymbol} (fee: ${fee})` });
    }

    const poolContract = IUniswapV3Pool__factory.connect(poolAddress, ethers.provider).connect(deployer);
    const poolBalance0 = await token0Contract.balanceOf(poolAddress);
    const poolBalance1 = await token1Contract.balanceOf(poolAddress);

    const liquidity = await poolContract.liquidity();

    if (liquidity === 0n) {
      // Prepare token amounts
      const token0Balance = await token0Contract.balanceOf(deployer.address);
      const token1Balance = await token1Contract.balanceOf(deployer.address);

      // Debug logging
      console.log(`Pool ${token0Symbol}-${token1Symbol}:`);
      console.log(`  token0 (${token0Symbol}): ${token0}, amount: ${ethers.formatUnits(token0Amount, await token0Contract.decimals())}`);
      console.log(`  token1 (${token1Symbol}): ${token1}, amount: ${ethers.formatUnits(token1Amount, await token1Contract.decimals())}`);

      if (token0Balance < token0Amount) {
        console.log(`Minting ${ethers.formatUnits(token0Amount, await token0Contract.decimals())} of token0 (${token0Symbol}) to ${deployer.address}`);
        await mint(token0, token0Amount);
      }
      if (token1Balance < token1Amount) {
        console.log(`Minting ${ethers.formatUnits(token1Amount, await token1Contract.decimals())} of token1 (${token1Symbol}) to ${deployer.address}`);
        await mint(token1, token1Amount);
      }

      // Approve tokens to NonfungiblePositionManager
      if ((await token0Contract.allowance(deployer.address, nonfungiblePositionManager)) < token0Amount) {
        await waitAndLogAccumulatedGasUsed(await token0Contract.connect(deployer).approve(nonfungiblePositionManager, token0Amount));
      }
      if ((await token1Contract.allowance(deployer.address, nonfungiblePositionManager)) < token1Amount) {
        await waitAndLogAccumulatedGasUsed(await token1Contract.connect(deployer).approve(nonfungiblePositionManager, token1Amount));
      }

      const tickSpacing = 60n; // For 3000 fee tier
      const MIN_TICK = -887272n;
      const MAX_TICK = 887272n;
      const tickLower = (MIN_TICK / tickSpacing) * tickSpacing;
      const tickUpper = (MAX_TICK / tickSpacing) * tickSpacing;

      // Add liquidity
      const tx = await nonfungiblePositionManager.connect(deployer).mint({
        token0,
        token1,
        fee,
        tickLower,
        tickUpper,
        amount0Desired: token0Amount,
        amount1Desired: token1Amount,
        amount0Min: 0n,
        amount1Min: 0n,
        recipient: deployer.address,
        deadline: Math.floor(Date.now() / 1000) + 300, // 5 minutes from now
      });
      await waitAndLogAccumulatedGasUsed(tx, { caption: `Add initial liquidity to UniswapV3 pool ${tokenASymbol} - ${tokenBSymbol} (fee: ${fee})` });
    } else {
      console.log(
        `Pool ${tokenASymbol}-${tokenBSymbol} (fee: ${fee}) already has liquidity: ${liquidity} (token0: ${ethers.formatUnits(poolBalance0, token0Decimals)}, token1: ${ethers.formatUnits(poolBalance1, token1Decimals)})`,
      );
    }
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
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
