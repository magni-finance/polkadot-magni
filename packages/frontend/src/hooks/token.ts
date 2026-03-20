/**
 * Hooks for token data
 */
import { ERC20Config, MockERC20Config, MockEarnConfig, STCoreConfig } from '@/contracts';
import { fromBitIntIfNotUndefined } from '@/lib/convert';
import { useContractList } from '@/providers/ContractProvider';
import { notificationService } from '@/services/notification/notificationService';

import { ReadContractErrorType, parseUnits, zeroAddress } from 'viem';
import { useAccount, useConfig, useReadContract, useReadContracts, useWriteContract } from 'wagmi';
import { simulateContract, waitForTransactionReceipt } from 'wagmi/actions';

import { QueryKey, useQueryClient } from '@tanstack/react-query';
import { zip } from 'lodash';

// ----------------------------------------------------------------------------
// Read (staiccall)
// ----------------------------------------------------------------------------

export function useTokenData(tokenAddress: string) {
  const { tokenList } = useContractList();
  const token = tokenList.find((token) => token.address.toLowerCase() === tokenAddress.toLowerCase());
  return token;
}

export function useTokenDecimals(tokenAddress: string): {
  decimals?: number;
  error?: Error | ReadContractErrorType | null; // TODO: use only one of undefined or null, not both
} {
  const token = useTokenData(tokenAddress);

  const { data: decimals, error } = useReadContract({
    ...ERC20Config(tokenAddress),
    functionName: 'decimals',
  });

  if (token) {
    return { decimals: token.decimals };
  }

  return { decimals, error };
}

export type TokenBalanceReturnType = ReturnType<typeof useTokenBalance>;

export function useTokenBalance(tokenAddress: string, accountAddress?: `0x${string}`) {
  const account = useAccount();
  accountAddress = accountAddress ?? account.address ?? zeroAddress;

  const { decimals } = useTokenDecimals(tokenAddress);

  const {
    data: balance,
    error,
    isPending,
    queryKey,
  } = useReadContract({
    ...ERC20Config(tokenAddress),
    functionName: 'balanceOf',
    args: [accountAddress],
  });

  return { balance: fromBitIntIfNotUndefined(balance, decimals ?? 0), error, isPending, queryKey };
}

export function useTokenBalances(accountAddress?: `0x${string}`) {
  const account = useAccount();
  accountAddress = accountAddress ?? account.address ?? zeroAddress;

  const { tokenList } = useContractList();

  const {
    data: balances,
    error,
    isPending,
    queryKey,
  } = useReadContracts({
    contracts: tokenList.map(
      (token) =>
        ({
          ...ERC20Config(token.address),
          functionName: 'balanceOf',
          args: [accountAddress],
        }) as const,
    ),
  });

  return {
    balances: zip(tokenList, balances ?? []).map(([token, balance]) => ({
      ...balance!,
      result: fromBitIntIfNotUndefined(balance?.result ?? 0n, token!.decimals ?? 0),
    })),
    error,
    isPending,
    queryKey,
  };
}

// ----------------------------------------------------------------------------
// Write (send transaction)
// ----------------------------------------------------------------------------

export function useApproveSendTransaction(tokenAddress: string, spender: `0x${string}`, amount: bigint) {
  const config = useConfig();
  const queryClient = useQueryClient();
  const account = useAccount();

  const allowance = useReadContract({
    ...ERC20Config(tokenAddress),
    functionName: 'allowance',
    args: [account.address ?? zeroAddress, spender],
  });

  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const shouldApprove =
    tokenAddress !== zeroAddress &&
    spender !== zeroAddress &&
    amount !== 0n &&
    allowance.status === 'success' &&
    allowance.data < amount;
  const canNext =
    tokenAddress !== zeroAddress &&
    spender !== zeroAddress &&
    allowance.status === 'success' &&
    allowance.data >= amount;

  const sendTransaction = async () => {
    if (!shouldApprove) return;

    const hash = await writeContractAsync({
      ...ERC20Config(tokenAddress),
      functionName: 'approve',
      args: [spender, amount],
    });
    await waitForTransactionReceipt(config, { hash });
    await queryClient.invalidateQueries({ queryKey: allowance.queryKey });

    // TODO: catch error
  };

  return { hash, sendTransaction, error, status, shouldApprove, canNext };
}

// Faucet (mint)
export function useMintSendTransaction(
  tokenAddress: string,
  amount?: bigint,
  queryKeys?: QueryKey[],
  reset?: () => void | Promise<void>,
) {
  const config = useConfig();
  const queryClient = useQueryClient();

  const account = useAccount();
  const token = useTokenData(tokenAddress);

  if (amount === undefined || amount === 0n) {
    amount = parseUnits('1', token?.decimals ?? 0);
  }

  const isSTCore = token?.symbol === 'stCORE';
  const earnAddressResult = useReadContract({
    ...STCoreConfig(tokenAddress),
    functionName: 'earn',
    query: {
      enabled: isSTCore,
    },
  });
  const earnAddress = earnAddressResult.data as `0x${string}` | undefined;

  const mockERC20Config = MockERC20Config(tokenAddress);
  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const sendTransaction = async () => {
    try {
      await simulateContract(config, {
        ...mockERC20Config,
        address: isSTCore ? earnAddress! : (tokenAddress as `0x${string}`),
        functionName: 'mint',
        args: [account.address ?? zeroAddress, amount],
      });
    } catch (error: any) {
      console.error('mint error (eth_call)', error);
      // Don't show notification here - let the component handle it
      throw error; // Re-throw to let component handle it
    }

    await writeContractAsync({
      ...mockERC20Config,
      address: isSTCore ? earnAddress! : (tokenAddress as `0x${string}`),
      functionName: 'mint',
      args: [account.address ?? zeroAddress, amount],
    })
      .then(async (hash) => {
        console.log('hash', hash);

        await waitForTransactionReceipt(config, { hash });
        await Promise.all(queryKeys?.map((queryKey) => queryClient.invalidateQueries({ queryKey })) ?? []);
        await reset?.();
      })
      .catch((error: any) => {
        console.error('mint error', error);
        notificationService.error('Mint Failed', error?.message || 'Failed to execute mint transaction', 'Transaction');
      });
  };

  return { hash, sendTransaction, error, status };
}
