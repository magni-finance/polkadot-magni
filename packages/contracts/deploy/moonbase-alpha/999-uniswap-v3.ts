import { ethers } from 'hardhat';

import { ZeroAddress, parseEther } from 'ethers';

import { MagniToken__mintInitialBalance } from '@deploy/common/token/MagniToken';
import { deployUniswap, getUniswapAddress } from '@deploy/uniswap/deploy';
import { getContractAddress, getNamedSigner, waitAndLogAccumulatedGasUsed } from '@lib';
import { IUniswapV3Pool__factory, NonfungiblePositionManager__factory, UniswapV3Factory__factory } from '@typechain-types';

export async function main() {
  const deployer = await getNamedSigner('deployer');

  // Use MockxcDOT as the WETH9 equivalent for Uniswap V3 deployment
  const weth9Address = getContractAddress('MockxcDOT');

  await deployUniswap(weth9Address).catch((error) => {
    if (error.message.includes('UNISWAP_ALREADY_DEPLOYED')) {
      console.log('Uniswap already deployed, skipping...');
    } else {
      throw error;
    }
  });

  const mDOTAddress = getContractAddress('MagniToken__mDOT');
  const xcDOTAddress = getContractAddress('MockxcDOT');
  const xcvDOTAddress = getContractAddress('MockxcvDOT');
  const xcLDOTAddress = getContractAddress('MockxcLDOT');

  const mint = async (tokenAddress: string, amount: bigint) => {
    if (tokenAddress === mDOTAddress) {
      return await MagniToken__mintInitialBalance(tokenAddress, deployer.address, amount);
    }
    const tokenContract = await ethers.getContractAt('MockERC20', tokenAddress);
    await waitAndLogAccumulatedGasUsed(await tokenContract.connect(deployer).mint(deployer.address, amount), {
      caption: `Mint ${ethers.formatUnits(amount, await tokenContract.decimals())} to ${deployer.address}`,
    });
  };

  // Pool params for Polkadot ecosystem
  // xcDOT ~$8, mDOT pegged to xcDOT (1:1)
  // xcvDOT (Bifrost vDOT): 1 xcvDOT = 1.05 xcDOT
  // xcLDOT (Acala LDOT): 1 xcLDOT = 1.03 xcDOT
  const AMOUNT = parseEther('1000000'); // 1M tokens
  const poolParams: Array<{ tokenA: string; tokenB: string; fee: bigint; initialTokenAAmount: bigint; initialTokenBAmount: bigint }> = [
    {
      // mDOT/xcDOT: 1:1
      tokenA: mDOTAddress,
      tokenB: xcDOTAddress,
      fee: 500n, // 0.05% fee tier for stable pairs
      initialTokenAAmount: AMOUNT,
      initialTokenBAmount: AMOUNT,
    },
    {
      // mDOT/xcvDOT: 1 xcvDOT = 1.05 xcDOT, so 1M mDOT <-> 952381 xcvDOT
      tokenA: mDOTAddress,
      tokenB: xcvDOTAddress,
      fee: 500n,
      initialTokenAAmount: AMOUNT,
      initialTokenBAmount: (AMOUNT * 1000000n) / 1050000n, // ~952381
    },
    {
      // mDOT/xcLDOT: 1 xcLDOT = 1.03 xcDOT, so 1M mDOT <-> 970874 xcLDOT
      tokenA: mDOTAddress,
      tokenB: xcLDOTAddress,
      fee: 500n,
      initialTokenAAmount: AMOUNT,
      initialTokenBAmount: (AMOUNT * 1000000n) / 1030000n, // ~970874
    },
  ];

  const v3Factory = UniswapV3Factory__factory.connect(getUniswapAddress('v3CoreFactory'), ethers.provider).connect(deployer);
  const nonfungiblePositionManager = NonfungiblePositionManager__factory.connect(
    getUniswapAddress('nonfungibleTokenPositionManager'),
    ethers.provider,
  ).connect(deployer);

  for (const { tokenA, tokenB, fee, initialTokenAAmount, initialTokenBAmount } of poolParams) {
    const tokenAContract = await ethers.getContractAt('MockERC20', tokenA);
    const tokenBContract = await ethers.getContractAt('MockERC20', tokenB);
    const tokenASymbol = await tokenAContract.symbol();
    const tokenBSymbol = await tokenBContract.symbol();

    const isSorted = tokenA.toLowerCase() < tokenB.toLowerCase();
    const [token0, token1] = isSorted ? [tokenA, tokenB] : [tokenB, tokenA];
    const [token0Amount, token1Amount] = isSorted ? [initialTokenAAmount, initialTokenBAmount] : [initialTokenBAmount, initialTokenAAmount];
    const [token0Symbol, token1Symbol] = isSorted ? [tokenASymbol, tokenBSymbol] : [tokenBSymbol, tokenASymbol];

    let poolAddress = await v3Factory.getPool(tokenA, tokenB, fee);
    if (poolAddress === ZeroAddress) {
      const tx = await v3Factory.createPool(tokenA, tokenB, fee);
      await waitAndLogAccumulatedGasUsed(tx, { caption: `Create UniswapV3 pool ${tokenASymbol}-${tokenBSymbol} (fee: ${fee})` });
      poolAddress = await v3Factory.getPool(tokenA, tokenB, fee);

      const sqrtPriceX96 = calculateSqrtPriceX96(token0Amount, token1Amount);
      console.log(`Calculated sqrtPriceX96: ${sqrtPriceX96.toString()}`);

      const poolContract = IUniswapV3Pool__factory.connect(poolAddress, ethers.provider).connect(deployer);
      const tx2 = await poolContract.initialize(sqrtPriceX96);
      await waitAndLogAccumulatedGasUsed(tx2, { caption: `Initialize UniswapV3 pool ${tokenASymbol}-${tokenBSymbol}` });
    }

    const poolContract = IUniswapV3Pool__factory.connect(poolAddress, ethers.provider).connect(deployer);
    const liquidity = await poolContract.liquidity();

    if (liquidity === 0n) {
      console.log(`Pool ${token0Symbol}-${token1Symbol}:`);
      console.log(`  token0 (${token0Symbol}): ${token0}, amount: ${ethers.formatUnits(token0Amount, await tokenAContract.decimals())}`);
      console.log(`  token1 (${token1Symbol}): ${token1}, amount: ${ethers.formatUnits(token1Amount, await tokenBContract.decimals())}`);

      const token0Contract = await ethers.getContractAt('MockERC20', token0);
      const token1Contract = await ethers.getContractAt('MockERC20', token1);

      if ((await token0Contract.balanceOf(deployer.address)) < token0Amount) {
        await mint(token0, token0Amount);
      }
      if ((await token1Contract.balanceOf(deployer.address)) < token1Amount) {
        await mint(token1, token1Amount);
      }

      if ((await token0Contract.allowance(deployer.address, nonfungiblePositionManager)) < token0Amount) {
        await waitAndLogAccumulatedGasUsed(await token0Contract.connect(deployer).approve(nonfungiblePositionManager, token0Amount));
      }
      if ((await token1Contract.allowance(deployer.address, nonfungiblePositionManager)) < token1Amount) {
        await waitAndLogAccumulatedGasUsed(await token1Contract.connect(deployer).approve(nonfungiblePositionManager, token1Amount));
      }

      // For 500 fee tier, tickSpacing = 10
      const tickSpacing = 10n;
      const MIN_TICK = -887272n;
      const MAX_TICK = 887272n;
      const tickLower = (MIN_TICK / tickSpacing) * tickSpacing;
      const tickUpper = (MAX_TICK / tickSpacing) * tickSpacing;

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
        deadline: Math.floor(Date.now() / 1000) + 600,
      });
      await waitAndLogAccumulatedGasUsed(tx, { caption: `Add liquidity to ${tokenASymbol}-${tokenBSymbol} pool` });
      console.log(`✓ Added liquidity to ${tokenASymbol}-${tokenBSymbol} pool`);
    } else {
      console.log(`Pool ${token0Symbol}-${token1Symbol} already has liquidity, skipping`);
    }
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

function sqrt(value: bigint): bigint {
  if (value < 2n) return value;
  let x = value;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + value / x) / 2n;
  }
  return x;
}

function calculateSqrtPriceX96(token0Amount: bigint, token1Amount: bigint): bigint {
  const Q96 = 2n ** 96n;
  const priceRatio = (token1Amount * Q96 * Q96) / token0Amount;
  return sqrt(priceRatio);
}
