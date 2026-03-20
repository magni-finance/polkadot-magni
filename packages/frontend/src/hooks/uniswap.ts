/**
 * Hooks for Uniswap V3 integration
 */
import { ERC20Config, UniswapQuoterV2Config, UniswapSwapRouter02Config } from '@/contracts';
import { useContractList } from '@/providers';
import { notificationService } from '@/services/notification/notificationService';

import { encodePacked, zeroAddress } from 'viem';
import { useAccount, useReadContract, useReadContracts, useWriteContract } from 'wagmi';
import { useConfig } from 'wagmi';
import { readContract, simulateContract, waitForTransactionReceipt } from 'wagmi/actions';

import { IUniswapV3Pool__factory } from '@IHB1-Foundation/magni-typechain';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

// Minimal ABI for Uniswap V3 Factory getPool function
const FACTORY_ABI = [
  {
    name: 'getPool',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'tokenA', type: 'address' },
      { name: 'tokenB', type: 'address' },
      { name: 'fee', type: 'uint24' },
    ],
    outputs: [{ name: 'pool', type: 'address' }],
  },
] as const;

// Fee tiers available in Uniswap V3 (in basis points / 10000)
export const FEE_TIERS = [100, 500, 3000, 10000] as const;
export type FeeTier = (typeof FEE_TIERS)[number];

export interface PoolInfo {
  poolAddress: string;
  price: number;
  sqrtPriceX96: bigint;
  token0: string;
  token1: string;
  fee: FeeTier;
  liquidity?: bigint;
  tick?: number;
}

/**
 * Calculate the price from sqrtPriceX96
 * sqrtPriceX96 represents sqrt(price) * 2^96
 * price = (sqrtPriceX96 / 2^96)^2
 *
 * @param sqrtPriceX96 The sqrt price from Uniswap pool
 * @param decimals0 Decimals of token0
 * @param decimals1 Decimals of token1
 * @param invert If true, returns price of token0 in terms of token1, otherwise token1 in terms of token0
 */
export function calculatePriceFromSqrtPriceX96(
  sqrtPriceX96: bigint,
  decimals0: number,
  decimals1: number,
  invert: boolean = false,
): number {
  // Convert sqrtPriceX96 to a number representation
  // price = (sqrtPriceX96 / 2^96)^2
  const Q96 = 2n ** 96n;

  // Calculate price with precision
  const price = Number(sqrtPriceX96) / Number(Q96);
  const priceSquared = price * price;

  // Adjust for decimals difference
  const decimalAdjustment = 10 ** (decimals1 - decimals0);
  const adjustedPrice = priceSquared * decimalAdjustment;

  return invert ? 1 / adjustedPrice : adjustedPrice;
}

/**
 * Hook to get pool addresses and prices for a token pair across all fee tiers
 * @param tokenA First token address
 * @param tokenB Second token address
 * @returns Array of pool information with addresses and prices
 */
export function useUniswapPools(
  tokenA?: string,
  tokenB?: string,
  tokenADecimals?: number,
  tokenBDecimals?: number,
): {
  pools: PoolInfo[];
  isLoading: boolean;
  error: Error | null;
} {
  const config = useConfig();
  const { uniswapMap } = useContractList();

  const factoryAddress = uniswapMap.v3CoreFactory;
  const [validPoolAddresses, setValidPoolAddresses] = useState<Array<{ address: string; fee: FeeTier }>>([]);
  const [checkingPools, setCheckingPools] = useState(false);

  // Check which pools actually exist by querying the factory contract
  useEffect(() => {
    async function checkPoolExistence() {
      if (!tokenA || !tokenB) {
        setValidPoolAddresses([]);
        return;
      }

      setCheckingPools(true);
      const validPools: Array<{ address: string; fee: FeeTier }> = [];

      // Query the factory contract for each fee tier to get the actual pool addresses
      for (const fee of FEE_TIERS) {
        try {
          // Get pool address from factory contract
          const poolAddress = await readContract(config, {
            address: factoryAddress as `0x${string}`,
            abi: FACTORY_ABI,
            functionName: 'getPool',
            args: [tokenA as `0x${string}`, tokenB as `0x${string}`, fee],
          });

          // Check if pool exists (non-zero address)
          if (poolAddress && poolAddress !== '0x0000000000000000000000000000000000000000') {
            // Verify the pool has liquidity by trying to read it
            try {
              await readContract(config, {
                address: poolAddress as `0x${string}`,
                abi: IUniswapV3Pool__factory.abi,
                functionName: 'liquidity',
              });

              validPools.push({ address: poolAddress, fee });
              // console.debug(
              //   `[useUniswapPools] Pool found for fee ${fee}: ${poolAddress} (tokenA: ${tokenA}, tokenB: ${tokenB})`,
              // );

              const balance0 = await readContract(config, {
                ...ERC20Config(tokenA),
                functionName: 'balanceOf',
                args: [poolAddress as `0x${string}`],
              });

              const balance1 = await readContract(config, {
                ...ERC20Config(tokenB),
                functionName: 'balanceOf',
                args: [poolAddress as `0x${string}`],
              });

              // console.debug(
              //   `[useUniswapPools] Pool balances for ${poolAddress} - TokenA: ${balance0}, TokenB: ${balance1}`,
              // );
            } catch {
              console.debug(`Pool at ${poolAddress} for fee tier ${fee} exists but has no liquidity`);
            }
          } else {
            // console.debug(`No pool exists for fee tier ${fee}`);
          }
        } catch (error) {
          // Error reading from factory, skip this fee tier
          console.debug(`Error querying factory for fee tier ${fee}:`, error);
        }
      }

      setValidPoolAddresses(validPools);
      setCheckingPools(false);
    }

    checkPoolExistence();
  }, [tokenA, tokenB, config, factoryAddress]);

  // Sort tokens to get token0 and token1
  const [token0, token1] =
    tokenA && tokenB && tokenA.toLowerCase() < tokenB.toLowerCase() ? [tokenA, tokenB] : [tokenB || '', tokenA || ''];

  const [decimals0, decimals1] =
    tokenA && tokenB && tokenA.toLowerCase() < tokenB.toLowerCase()
      ? [tokenADecimals || 18, tokenBDecimals || 18]
      : [tokenBDecimals || 18, tokenADecimals || 18];

  // Prepare contract reads only for valid pools
  const contracts = validPoolAddresses
    .map(({ address }) => [
      {
        address: address as `0x${string}`,
        abi: IUniswapV3Pool__factory.abi,
        functionName: 'slot0',
      },
      {
        address: address as `0x${string}`,
        abi: IUniswapV3Pool__factory.abi,
        functionName: 'liquidity',
      },
    ])
    .flat();

  // Read pool data from valid pools only
  const {
    data,
    isLoading: readingData,
    error,
  } = useReadContracts({
    contracts: contracts.length > 0 ? contracts : undefined,
  });

  // Parse the results
  const pools: PoolInfo[] = [];

  if (data && !readingData && !error) {
    for (let i = 0; i < validPoolAddresses.length; i++) {
      const slot0Index = i * 2;
      const liquidityIndex = i * 2 + 1;

      const slot0Data = data[slot0Index];
      const liquidityData = data[liquidityIndex];

      if (slot0Data?.status === 'success' && slot0Data.result) {
        // slot0 returns a tuple: [sqrtPriceX96, tick, observationIndex, observationCardinality, observationCardinalityNext, feeProtocol, unlocked]
        const slot0Result = slot0Data.result as readonly [bigint, number, number, number, number, number, boolean];
        const sqrtPriceX96 = slot0Result[0];
        const tick = slot0Result[1];
        const liquidity = liquidityData?.status === 'success' ? (liquidityData.result as bigint) : undefined;

        // Only include pools that have been initialized (have liquidity or price set)
        if (sqrtPriceX96 && sqrtPriceX96 > 0n) {
          const price = calculatePriceFromSqrtPriceX96(sqrtPriceX96, decimals0, decimals1, false);

          pools.push({
            poolAddress: validPoolAddresses[i].address,
            price,
            sqrtPriceX96,
            token0,
            token1,
            fee: validPoolAddresses[i].fee,
            liquidity,
            tick,
          });
        }
      }
    }
  }

  return {
    pools,
    isLoading: checkingPools || readingData,
    error: error as Error | null,
  };
}

/**
 * Get the best pool (highest liquidity) for a token pair
 */
export function useBestUniswapPool(
  tokenA?: string,
  tokenB?: string,
  tokenADecimals?: number,
  tokenBDecimals?: number,
): {
  pool: PoolInfo | null;
  isLoading: boolean;
  error: Error | null;
} {
  const { pools, isLoading, error } = useUniswapPools(tokenA, tokenB, tokenADecimals, tokenBDecimals);

  // Find the pool with the highest liquidity
  const bestPool = pools.reduce(
    (best, current) => {
      if (!best) return current;
      if (!current.liquidity) return best;
      if (!best.liquidity) return current;
      return current.liquidity > best.liquidity ? current : best;
    },
    null as PoolInfo | null,
  );

  return {
    pool: bestPool,
    isLoading,
    error,
  };
}

/**
 * Calculate the output amount for a swap
 * This is a simplified calculation and doesn't account for slippage or fees
 */
export function calculateSwapOutput(
  inputAmount: bigint,
  inputDecimals: number,
  outputDecimals: number,
  price: number,
  isToken0Input: boolean,
): bigint {
  // Convert input amount to a normalized value
  const normalizedInput = Number(inputAmount) / 10 ** inputDecimals;

  // Calculate output based on price
  const normalizedOutput = isToken0Input ? normalizedInput * price : normalizedInput / price;

  // Convert back to token units
  const outputAmount = BigInt(Math.floor(normalizedOutput * 10 ** outputDecimals));

  return outputAmount;
}

/**
 * Quote parameters for exact input single swap
 */
export interface QuoteExactInputSingleParams {
  tokenIn: string;
  tokenOut: string;
  amountIn: bigint;
  fee: FeeTier;
  sqrtPriceLimitX96?: bigint;
}

/**
 * Quote result from QuoterV2
 */
export interface QuoteResult {
  amountOut: bigint;
  sqrtPriceX96After: bigint;
  initializedTicksCrossed: number;
  gasEstimate: bigint;
}

/**
 * Hook to get a quote for an exact input single swap using Uniswap V3 QuoterV2
 *
 * @param params Quote parameters including tokens, amount, and fee tier
 * @returns Quote result with expected output amount and other swap details
 *
 * @example
 * ```ts
 * const { data: quote, isLoading, error } = useQuoteExactInputSingle({
 *   tokenIn: wethAddress,
 *   tokenOut: usdcAddress,
 *   amountIn: parseUnits('1', 18), // 1 WETH
 *   fee: 3000, // 0.3% fee tier
 * });
 * ```
 */
export function useQuoteExactInputSingle(params?: QuoteExactInputSingleParams): {
  data: QuoteResult | undefined;
  isLoading: boolean;
  error: Error | null;
  isSuccess: boolean;
} {
  const { uniswapMap, chainId } = useContractList();

  const quoterV2Address = uniswapMap.quoterV2;

  // Prepare the contract read
  const {
    data: rawData,
    isLoading,
    error,
    isSuccess,
  } = useReadContract({
    ...UniswapQuoterV2Config(quoterV2Address, chainId),
    functionName: 'quoteExactInputSingle',
    args: params
      ? [
          {
            tokenIn: params.tokenIn as `0x${string}`,
            tokenOut: params.tokenOut as `0x${string}`,
            amountIn: params.amountIn,
            fee: params.fee,
            sqrtPriceLimitX96: params.sqrtPriceLimitX96 || 0n,
          },
        ]
      : undefined,
    query: {
      enabled: !!params && !!params.tokenIn && !!params.tokenOut && params.amountIn > 0n,
    },
  });

  // Parse the result
  const data = useMemo<QuoteResult | undefined>(() => {
    if (!rawData || !isSuccess) return undefined;
    // The result is a tuple: [amountOut, sqrtPriceX96After, initializedTicksCrossed, gasEstimate]
    const result = rawData as readonly [bigint, bigint, number, bigint];

    return {
      amountOut: result[0],
      sqrtPriceX96After: result[1],
      initializedTicksCrossed: result[2],
      gasEstimate: result[3],
    };
  }, [rawData, isSuccess]);

  return {
    data,
    isLoading,
    error: error as Error | null,
    isSuccess,
  };
}

/**
 * Hook to get a quote with automatic pool selection
 * This combines pool discovery with quote fetching
 *
 * @param tokenIn Input token address
 * @param tokenOut Output token address
 * @param amountIn Input amount
 * @param tokenInDecimals Input token decimals
 * @param tokenOutDecimals Output token decimals
 * @returns Quote result from the best available pool
 */
export function useQuoteWithBestPool(
  tokenIn?: string,
  tokenOut?: string,
  amountIn?: bigint,
  tokenInDecimals?: number,
  tokenOutDecimals?: number,
): {
  quote: QuoteResult | undefined;
  pool: PoolInfo | null;
  isLoading: boolean;
  error: Error | null;
} {
  // First, find the best pool
  const {
    pool,
    isLoading: poolLoading,
    error: poolError,
  } = useBestUniswapPool(tokenIn, tokenOut, tokenInDecimals, tokenOutDecimals);

  // Then get a quote using the best pool's fee tier
  const {
    data: quote,
    isLoading: quoteLoading,
    error: quoteError,
  } = useQuoteExactInputSingle(
    pool && tokenIn && tokenOut && amountIn
      ? {
          tokenIn,
          tokenOut,
          amountIn,
          fee: pool.fee,
        }
      : undefined,
  );

  return {
    quote,
    pool,
    isLoading: poolLoading || quoteLoading,
    error: poolError || quoteError,
  };
}

/**
 * Simplified hook to get a swap quote
 * @param tokenIn Input token address
 * @param tokenOut Output token address
 * @param amountIn Input amount in wei
 * @returns Quote amount and loading/error states
 */
export function useUniswapQuote(
  tokenIn: string,
  tokenOut: string,
  amountIn: bigint,
): {
  quote: bigint | undefined;
  loading: boolean;
  error: string | null;
} {
  const { tokenList } = useContractList();

  // Get token decimals
  const tokenInData = tokenList.find((t) => t.address.toLowerCase() === tokenIn.toLowerCase());
  const tokenOutData = tokenList.find((t) => t.address.toLowerCase() === tokenOut.toLowerCase());

  const {
    quote: quoteResult,
    isLoading,
    error: quoteError,
  } = useQuoteWithBestPool(tokenIn, tokenOut, amountIn, tokenInData?.decimals, tokenOutData?.decimals);

  return {
    quote: quoteResult?.amountOut,
    loading: isLoading,
    error: quoteError?.message || null,
  };
}

/**
 * Hook to check token allowance for the Uniswap router
 * @param tokenAddress Token contract address
 * @param ownerAddress Token owner address
 * @returns Current allowance amount
 */
export function useTokenAllowance(tokenAddress: string, ownerAddress?: string) {
  const { uniswapMap } = useContractList();
  const routerAddress = uniswapMap.swapRouter02;

  return useReadContract({
    address: tokenAddress as `0x${string}`,
    abi: [
      {
        name: 'allowance',
        type: 'function',
        stateMutability: 'view',
        inputs: [
          { name: 'owner', type: 'address' },
          { name: 'spender', type: 'address' },
        ],
        outputs: [{ name: '', type: 'uint256' }],
      },
    ] as const,
    functionName: 'allowance',
    args: ownerAddress ? [ownerAddress as `0x${string}`, routerAddress as `0x${string}`] : undefined,
    query: {
      enabled: !!ownerAddress && !!tokenAddress && tokenAddress !== zeroAddress,
    },
  });
}

/**
 * Hook to find the best path for swapping, potentially through mBTC
 * @param tokenIn Input token address
 * @param tokenOut Output token address
 * @param amountIn Input amount
 * @returns Best swap path and estimated output
 */
export function useBestSwapPath(tokenIn?: string, tokenOut?: string, amountIn?: bigint) {
  const { tokenList } = useContractList();

  const tokenInData = tokenList.find((t) => t.address.toLowerCase() === tokenIn?.toLowerCase());
  const tokenOutData = tokenList.find((t) => t.address.toLowerCase() === tokenOut?.toLowerCase());

  const intermediateToken =
    tokenInData?.symbol.endsWith('KAIA') && tokenOutData?.symbol.endsWith('KAIA')
      ? tokenList.find((t) => t.symbol === 'mKAIA')
      : tokenInData?.symbol.endsWith('CORE') && tokenOutData?.symbol.endsWith('CORE')
        ? tokenList.find((t) => t.symbol === 'mCORE')
        : tokenList.find((t) => t.symbol === 'mBTC');

  // Check direct pool
  const { pool: directPool, isLoading: directPoolLoading } = useBestUniswapPool(
    tokenIn,
    tokenOut,
    tokenList.find((t) => t.address === tokenIn)?.decimals,
    tokenList.find((t) => t.address === tokenOut)?.decimals,
  );

  // Check pool through mBTC if no direct pool and neither token is mBTC
  const shouldCheckMultihop =
    !directPool && intermediateToken && tokenIn !== intermediateToken.address && tokenOut !== intermediateToken.address;

  // Check tokenIn -> mBTC pool
  const { pool: inToIntermediatePool, isLoading: inToIntermediatePoolLoading } = useBestUniswapPool(
    shouldCheckMultihop ? tokenIn : undefined,
    shouldCheckMultihop ? intermediateToken?.address : undefined,
    tokenList.find((t) => t.address === tokenIn)?.decimals,
    intermediateToken?.decimals,
  );

  // Check mBTC -> tokenOut pool
  const { pool: intermediateTokenToOutPool, isLoading: intermediateTokenToOutPoolLoading } = useBestUniswapPool(
    shouldCheckMultihop ? intermediateToken?.address : undefined,
    shouldCheckMultihop ? tokenOut : undefined,
    intermediateToken?.decimals,
    tokenList.find((t) => t.address === tokenOut)?.decimals,
  );

  // Get quotes for both paths
  const { data: directQuote } = useQuoteExactInputSingle(
    directPool && tokenIn && tokenOut && amountIn
      ? {
          tokenIn,
          tokenOut,
          amountIn,
          fee: directPool.fee,
        }
      : undefined,
  );

  // Get quote for first hop of multihop
  const { data: firstHopQuote } = useQuoteExactInputSingle(
    inToIntermediatePool && tokenIn && intermediateToken && amountIn
      ? {
          tokenIn,
          tokenOut: intermediateToken.address,
          amountIn,
          fee: inToIntermediatePool.fee,
        }
      : undefined,
  );

  // Get quote for second hop of multihop
  const { data: secondHopQuote } = useQuoteExactInputSingle(
    intermediateTokenToOutPool && intermediateToken && tokenOut && firstHopQuote?.amountOut
      ? {
          tokenIn: intermediateToken.address,
          tokenOut,
          amountIn: firstHopQuote.amountOut,
          fee: intermediateTokenToOutPool.fee,
        }
      : undefined,
  );

  const isLoading =
    directPoolLoading || (shouldCheckMultihop && (inToIntermediatePoolLoading || intermediateTokenToOutPoolLoading));

  return {
    isMultihop: !directPool && !!inToIntermediatePool && !!intermediateTokenToOutPool,
    directPool,
    inToIntermediatePool: inToIntermediatePool,
    intermediateTokenToOutPool: intermediateTokenToOutPool,
    intermediateToken,
    intermediateTokenAddress: intermediateToken?.address,
    estimatedOutput: directQuote?.amountOut || secondHopQuote?.amountOut,
    firstHopOutput: firstHopQuote?.amountOut,
    isLoading,
  };
}

/**
 * Hook to execute a swap on Uniswap V3 using exactInputSingle or exactInput for multihop
 * @param tokenIn Input token address
 * @param tokenOut Output token address
 * @param amountIn Input amount in wei
 * @param minAmountOut Minimum output amount (with slippage)
 * @param path Swap path information
 * @returns Swap transaction functions and state
 */
export function useUniswapSwap(
  tokenIn: string,
  tokenOut: string,
  amountIn: bigint,
  minAmountOut: bigint,
  path: {
    isMultihop: boolean;
    directPool?: any;
    inToIntermediatePool?: any;
    intermediateTokenToOutPool?: any;
    intermediateTokenAddress?: string;
  },
) {
  const config = useConfig();
  const queryClient = useQueryClient();
  const { address: accountAddress } = useAccount();
  const { uniswapMap, chainId } = useContractList();

  const swapRouter02Config = UniswapSwapRouter02Config(uniswapMap.swapRouter02, chainId);
  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const sendTransaction = async () => {
    if (!accountAddress) {
      console.error('Wallet not connected');
      throw new Error('Wallet not connected');
    }

    try {
      if (path.isMultihop && path.intermediateTokenAddress) {
        // Multihop swap through intermediate token using exactInput
        const pathBytes = encodePacked(
          ['address', 'uint24', 'address', 'uint24', 'address'],
          [
            tokenIn as `0x${string}`,
            path.inToIntermediatePool?.fee || 3000,
            path.intermediateTokenAddress as `0x${string}`,
            path.intermediateTokenToOutPool?.fee || 3000,
            tokenOut as `0x${string}`,
          ],
        );

        // First simulate the multihop swap
        await simulateContract(config, {
          ...swapRouter02Config,
          functionName: 'exactInput',
          args: [
            {
              path: pathBytes,
              recipient: accountAddress,
              amountIn,
              amountOutMinimum: minAmountOut,
            },
          ],
        });

        // Execute the multihop swap
        await writeContractAsync({
          ...swapRouter02Config,
          functionName: 'exactInput',
          args: [
            {
              path: pathBytes,
              recipient: accountAddress,
              amountIn,
              amountOutMinimum: minAmountOut,
            },
          ],
        })
          .then(async (hash) => {
            console.log('Multihop swap hash:', hash);
            await waitForTransactionReceipt(config, { hash });
            await queryClient.invalidateQueries();
          })
          .catch((error: unknown) => {
            console.error('Multihop swap error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to execute multihop swap';
            notificationService.error('Swap Failed', errorMessage, 'Transaction');
            throw error;
          });
      } else {
        // Direct swap using exactInputSingle
        const fee = path.directPool?.fee || 3000;

        await simulateContract(config, {
          ...swapRouter02Config,
          functionName: 'exactInputSingle',
          args: [
            {
              tokenIn: tokenIn as `0x${string}`,
              tokenOut: tokenOut as `0x${string}`,
              fee,
              recipient: accountAddress,
              amountIn,
              amountOutMinimum: minAmountOut,
              sqrtPriceLimitX96: 0n,
            },
          ],
        });

        await writeContractAsync({
          ...swapRouter02Config,
          functionName: 'exactInputSingle',
          args: [
            {
              tokenIn: tokenIn as `0x${string}`,
              tokenOut: tokenOut as `0x${string}`,
              fee,
              recipient: accountAddress,
              amountIn,
              amountOutMinimum: minAmountOut,
              sqrtPriceLimitX96: 0n,
            },
          ],
        })
          .then(async (hash) => {
            console.log('Swap hash:', hash);
            await waitForTransactionReceipt(config, { hash });
            await queryClient.invalidateQueries();
          })
          .catch((error: unknown) => {
            console.error('Swap error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to execute swap';
            notificationService.error('Swap Failed', errorMessage, 'Transaction');
            throw error;
          });
      }
    } catch (error: unknown) {
      console.error('Swap execution error:', error);
      throw error;
    }
  };

  return { hash, sendTransaction, error, status };
}
