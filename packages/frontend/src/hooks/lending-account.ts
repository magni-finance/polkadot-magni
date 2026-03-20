/**
 * Hooks for lending account
 */
import { AdapterConfig, ERC20Config, LendingAccountConfig, LendingAccountFactoryConfig } from '@/contracts';
import { useContractList } from '@/providers/ContractProvider';
import { notificationService } from '@/services/notification/notificationService';

import { formatUnits, isAddress, zeroAddress } from 'viem';
import { useAccount, useConfig, useReadContract, useSimulateContract, useWriteContract } from 'wagmi';
import { readContract, simulateContract, waitForTransactionReceipt } from 'wagmi/actions';

import { QueryKey, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

// ----------------------------------------------------------------------------
// Read (staiccall)
// ----------------------------------------------------------------------------

export function useLendingAccount() {
  const account = useAccount();
  const { contractMap, chainId } = useContractList();

  const res = useReadContract({
    ...LendingAccountFactoryConfig(contractMap?.AccountFactory.address ?? zeroAddress, chainId),
    functionName: 'accounts',
    args: [account.address ?? zeroAddress],
  });

  return {
    address: res.data,
    ...res,
  };
}

// ----------------------------------------------------------------------------
// Write (send transaction)
// ----------------------------------------------------------------------------

export function useCreateAccountSendTransaction() {
  const config = useConfig();
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();
  const referral = searchParams.get('referral') as `0x${string}` | null;

  const { chainId } = useContractList();

  const lendingAccount = useLendingAccount();

  const { contractMap } = useContractList();

  const { data: hash, writeContractAsync, ...res } = useWriteContract();

  const sendTransaction = async () => {
    await writeContractAsync({
      ...LendingAccountFactoryConfig(contractMap?.AccountFactory.address ?? zeroAddress, chainId),
      functionName: 'createAccount',
      args: referral !== null && isAddress(referral) ? [referral] : [],
    })
      .then(async (hash) => {
        await waitForTransactionReceipt(config, { hash });
        await queryClient.invalidateQueries({ queryKey: lendingAccount.queryKey });
      })
      .catch((error) => {
        console.error('createAccount error', error);
        // TODO: render error
      });
  };

  return { hash, sendTransaction, ...res };
}

export function useDepositSendTransaction(
  adapterAddress: `0x${string}`,
  collateralAddress: `0x${string}`,
  amount: bigint,
  queryKeys?: QueryKey[],
  reset?: () => void | Promise<void>,
) {
  const config = useConfig();
  const queryClient = useQueryClient();

  const { chainId } = useContractList();

  const lendingAccount = useLendingAccount();
  const lendingAccountConfig = LendingAccountConfig(lendingAccount.address ?? zeroAddress, chainId);

  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const account = useAccount();

  const sendTransaction = async () => {
    // TODO: render error
    if (!lendingAccount.address) {
      console.error(`lendingAccount.address is not defined`);
      throw new Error('Lending account is not defined');
    }

    await (async () => {
      try {
        console.log('[deposit] lendingAccount', lendingAccount.address);
        console.log('[deposit] adapterAddress', adapterAddress);
        console.log('[deposit] collateralAddress', collateralAddress);

        const allowance = await readContract(config, {
          ...ERC20Config(collateralAddress),
          functionName: 'allowance',
          args: [account.address!, lendingAccount.address as `0x${string}`],
        });

        console.log('[deposit] allowance', formatUnits(allowance, 18));
      } catch (error) {
        console.error('error', error);
      }
    })();

    try {
      await simulateContract(config, {
        ...lendingAccountConfig,
        functionName: 'deposit',
        args: [adapterAddress, collateralAddress, amount, lendingAccount.address as `0x${string}`],
      });
    } catch (error: unknown) {
      console.error('deposit error (eth_call)', error);
      // Don't show notification here - let the component handle it
      throw error; // Re-throw to let component handle it
    }

    await writeContractAsync({
      ...lendingAccountConfig,
      functionName: 'deposit',
      args: [adapterAddress, collateralAddress, amount, lendingAccount.address as `0x${string}`],
    })
      .then(async (hash) => {
        console.log('hash', hash);

        await waitForTransactionReceipt(config, { hash });
        await Promise.all(queryKeys?.map((queryKey) => queryClient.invalidateQueries({ queryKey })) ?? []);
        await reset?.();
      })
      .catch((error: unknown) => {
        console.error('deposit error', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to execute deposit transaction';
        notificationService.error('Deposit Failed', errorMessage, 'Transaction');
      });
  };

  return { hash, sendTransaction, error, status };
}

/**
 * Hook for executing Uniswap V3 flash swap on lending account
 *
 * This function performs a flash swap operation that:
 * 1. Executes a swap on a Uniswap V3 pool
 * 2. In the callback, deposits collateral to an adapter and mints mToken from a cauldron
 * 3. Uses the minted mToken to pay for the swap
 *
 * @param poolAddress - The Uniswap V3 pool address for the swap
 * @param zeroForOne - Swap direction (true = token0 to token1, false = token1 to token0)
 * @param amountSpecified - The amount for the swap (positive = exact input, negative = exact output)
 * @param sqrtPriceLimitX96 - The price limit for the swap in Q64.96 format
 * @param cauldronAddress - The cauldron contract address to mint mToken from
 * @param collateralAddress - The collateral token address
 * @param mTokenAmount - The amount of mToken to mint
 * @param adapterAddress - The adapter contract address for depositing collateral
 * @param initialDepositAmount - The amount of initial deposit
 * @param queryKeys - Optional query keys to invalidate after transaction
 * @param reset - Optional reset function to call after successful transaction
 */
export function useUniswapV3FlashSwapSendTransaction(
  poolAddress: `0x${string}`,
  zeroForOne: boolean,
  amountSpecified: bigint,
  sqrtPriceLimitX96: bigint,
  cauldronAddress: `0x${string}`,
  collateralAddress: `0x${string}`,
  mTokenAmount: bigint,
  adapterAddress: `0x${string}`,
  initialDepositAmount: bigint,
  queryKeys?: QueryKey[],
  reset?: () => void | Promise<void>,
) {
  const config = useConfig();
  const queryClient = useQueryClient();

  const { chainId } = useContractList();

  const lendingAccount = useLendingAccount();
  const lendingAccountConfig = LendingAccountConfig(lendingAccount.address ?? zeroAddress, chainId);

  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const args = [
    {
      pool: poolAddress,
      zeroForOne: zeroForOne,
      amountSpecified: amountSpecified,
      sqrtPriceLimitX96: sqrtPriceLimitX96,
      cauldron: cauldronAddress,
      collateral: collateralAddress,
      mTokenAmount: mTokenAmount,
      adapter: adapterAddress,
      transferRemainder: true,
    },
    initialDepositAmount,
  ] as const;

  const simulateResult = useSimulateContract({
    ...lendingAccountConfig,
    functionName: 'uniswapV3FlashSwap',
    args,
    query: { enabled: amountSpecified !== 0n && mTokenAmount !== 0n },
  });

  const sendTransaction = async () => {
    // TODO: render error
    if (!lendingAccount.address) {
      console.error(`lendingAccount.address is not defined`);
      throw new Error('Lending account is not defined');
    }

    try {
      await simulateContract(config, {
        ...lendingAccountConfig,
        functionName: 'uniswapV3FlashSwap',
        args,
      });
    } catch (error: unknown) {
      console.error('uniswapV3FlashSwap error (eth_call)', error);
      // Don't show notification here - let the component handle it
      throw error; // Re-throw to let component handle it
    }

    await writeContractAsync({
      ...lendingAccountConfig,
      functionName: 'uniswapV3FlashSwap',
      args,
    })
      .then(async (hash) => {
        console.log('hash', hash);

        await waitForTransactionReceipt(config, { hash });
        await Promise.all(queryKeys?.map((queryKey) => queryClient.invalidateQueries({ queryKey })) ?? []);
        await reset?.();
      })
      .catch((error: unknown) => {
        console.error('uniswapV3FlashSwap error', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to execute flash swap transaction';
        notificationService.error('Uniswap V3 Flash Swap Failed', errorMessage, 'Transaction');
      });
  };

  return { hash, sendTransaction, error, status, simulateResult };
}

export function useRedeemSendTransaction(
  adapterAddress: `0x${string}`,
  collateralAddress: `0x${string}`,
  assets: bigint,
  queryKeys?: QueryKey[],
  reset?: () => void | Promise<void>,
) {
  const config = useConfig();
  const queryClient = useQueryClient();

  const { chainId } = useContractList();

  const account = useAccount();
  const lendingAccount = useLendingAccount();
  const lendingAccountConfig = LendingAccountConfig(lendingAccount.address ?? zeroAddress, chainId);

  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  // Convert assets to shares using the adapter contract
  const adapterConfig = AdapterConfig(adapterAddress, chainId);
  const sharesCall = useReadContract({
    ...adapterConfig,
    functionName: 'convertToShares',
    args: [collateralAddress, assets],
  });

  const sendTransaction = async () => {
    // TODO: render error
    if (!lendingAccount.address) {
      console.error(`lendingAccount.address is not defined`);
      throw new Error('Lending account is not defined');
    }

    if (sharesCall.isError) {
      console.error('shares__call error', sharesCall.error);
      throw new Error(`Failed to get shares: ${sharesCall.error.message}`);
    }

    const shares = sharesCall.data;
    if (shares === undefined) {
      console.error('shares__call data is undefined');
      throw new Error('Shares data is undefined');
    }

    if (shares === 0n) {
      console.warn('Shares is 0, skipping redeem');
      return;
    }

    try {
      await simulateContract(config, {
        ...lendingAccountConfig,
        functionName: 'redeem',
        args: [
          adapterAddress,
          collateralAddress,
          shares,
          account.address! as `0x${string}`,
          lendingAccount.address as `0x${string}`,
        ],
      });
    } catch (error: unknown) {
      console.error('redeem error (eth_call)', error);
      // Don't show notification here - let the component handle it
      throw error; // Re-throw to let component handle it
    }

    await writeContractAsync({
      ...lendingAccountConfig,
      functionName: 'redeem',
      args: [
        adapterAddress,
        collateralAddress,
        shares,
        account.address! as `0x${string}`,
        lendingAccount.address as `0x${string}`,
      ],
    })
      .then(async (hash) => {
        console.log('hash', hash);

        await waitForTransactionReceipt(config, { hash });
        await Promise.all(queryKeys?.map((queryKey) => queryClient.invalidateQueries({ queryKey })) ?? []);
        await reset?.();
      })
      .catch((error: unknown) => {
        console.error('redeem error', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to execute withdraw transaction';
        notificationService.error('Withdraw Failed', errorMessage, 'Transaction');
      });
  };

  return { hash, sendTransaction, error, status };
}
