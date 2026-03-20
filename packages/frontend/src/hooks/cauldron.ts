import { AdapterConfig, CauldronConfig } from '@/contracts';
import { fromBigInt, fromBitIntIfNotUndefined, fromRebase, toBigInt } from '@/lib/convert';
import { useContractList } from '@/providers/ContractProvider';
import { notificationService } from '@/services/notification/notificationService';

import { ChainDisconnectedError, ReadContractErrorType, formatUnits, parseUnits, zeroAddress } from 'viem';
import { useAccount, useConfig, useReadContract, useReadContracts, useWriteContract } from 'wagmi';
import { ReadContractsErrorType, simulateContract, waitForTransactionReceipt } from 'wagmi/actions';

import { Rebase, RebaseBigNumber } from '@IHB1-Foundation/magni-common';
import { QueryKey, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useLendingAccount } from './lending-account';

// ----------------------------------------------------------------------------
// Read (staiccall)
// ----------------------------------------------------------------------------

/// @notice data is converted to BigNumber.js
export function useCauldronListData() {
  const { cauldronList } = useContractList();

  return cauldronList.map((c) => ({
    ...c,
    ...useCalidronData(c.cauldronAddress),
  }));
}

export type CalidronDataReturnType = ReturnType<typeof useCalidronData>;

/// @notice data is converted to BigNumber.js
export function useCalidronData(cauldronAddress: string) {
  const account = useAccount();
  const lendingAccount = useLendingAccount();
  const { tokenList, chainId } = useContractList();

  // aggregated response
  const aggregatedResponse: {
    error: ReadContractsErrorType | Error | null;
    isPending: boolean;
    isSuccess: boolean;
    queryKeys: QueryKey[];
  } = {
    error: null,
    isPending: false,
    isSuccess: false,
    queryKeys: [],
  };
  const aggregateResponse = (
    readResponse: ReturnType<typeof useReadContracts> | ReturnType<typeof useReadContract>,
  ) => {
    aggregatedResponse.error ||= readResponse.error;
    // isLoading = isPending && isFetching: disabled queries have isFetching=false so they won't block loading
    aggregatedResponse.isPending ||= readResponse.isLoading;
    aggregatedResponse.isSuccess ||= readResponse.isSuccess;
    aggregatedResponse.queryKeys.push(readResponse.queryKey);
  };

  // call Cauldron contract
  const cauldronConfig = CauldronConfig(cauldronAddress, chainId);
  const cauldronCalls = useReadContracts({
    contracts: [
      { ...cauldronConfig, functionName: 'BORROW_OPENING_FEE', args: [] },
      { ...cauldronConfig, functionName: 'COLLATERIZATION_RATE', args: [] },
      { ...cauldronConfig, functionName: 'LIQUIDATION_MULTIPLIER', args: [] },
      { ...cauldronConfig, functionName: 'accrueInfo', args: [] },
      { ...cauldronConfig, functionName: 'adapter', args: [] },
      { ...cauldronConfig, functionName: 'collateral', args: [] },
      { ...cauldronConfig, functionName: 'oracle', args: [] },
      { ...cauldronConfig, functionName: 'borrowLimit', args: [] },
      { ...cauldronConfig, functionName: 'totalCollateralShare', args: [] },
      { ...cauldronConfig, functionName: 'totalBorrow', args: [] },
      { ...cauldronConfig, functionName: 'userBorrowPart', args: [account.address ?? zeroAddress] },
      { ...cauldronConfig, functionName: 'exchangeRate', args: [] },
      { ...cauldronConfig, functionName: 'mToken', args: [] },
    ],
  });
  aggregateResponse(cauldronCalls);

  const [
    BORROW_OPENING_FEE,
    COLLATERIZATION_RATE,
    LIQUIDATION_MULTIPLIER,
    accrueInfo,
    adapter,
    collateral,
    oracle,
    borrowLimit,
    totalCollateralShare,
    totalBorrow,
    userBorrowPart,
    exchangeRate,
    mToken,
  ] = cauldronCalls.data || [];

  const collateralTokenData = tokenList.find(
    (t) => t.address.toLowerCase() === collateral?.result?.toString().toLowerCase(),
  );
  const mTokenData = tokenList.find((t) => t.address.toLowerCase() === mToken?.result?.toString().toLowerCase());

  // call Adapter contract
  const adapterAddress = adapter?.result as string | undefined;
  const hasValidAdapter = !!(adapterAddress && adapterAddress !== zeroAddress && adapterAddress !== '');
  const adapterConfig = AdapterConfig(adapterAddress ?? zeroAddress, chainId);

  const adapterCall__userShares = useReadContract({
    ...adapterConfig,
    functionName: 'sharesOf',
    args: [lendingAccount.address ?? zeroAddress],
    query: {
      enabled: hasValidAdapter && !!lendingAccount.address,
    },
  });
  aggregateResponse(adapterCall__userShares);

  const adapterCall__totals = useReadContract({
    ...adapterConfig,
    functionName: 'totals',
    args: [],
    query: {
      enabled: hasValidAdapter,
    },
  });
  aggregateResponse(adapterCall__totals);

  const adapterCall__userSharesInAsset = useReadContract({
    ...adapterConfig,
    functionName: 'convertToAssets',
    args: [collateralTokenData?.address as `0x${string}`, adapterCall__userShares.data ?? 0n],
    query: {
      enabled: hasValidAdapter && adapterCall__userShares.data !== undefined && !!collateralTokenData?.address,
    },
  });
  aggregateResponse(adapterCall__userSharesInAsset);

  // Only set error once cauldron calls have resolved (collateral address is available)
  if (!aggregatedResponse.isPending && collateral?.result && !collateralTokenData) {
    aggregatedResponse.error ??= new Error(`collateral token data is undefined`);
  }
  if (!aggregatedResponse.isPending && mToken?.result && !mTokenData) {
    aggregatedResponse.error ??= new Error(`mToken token data is undefined`);
  }

  const mTokenDecimals = mTokenData?.decimals ?? 0;
  const collateralDecimals = collateralTokenData?.decimals ?? 0;

  const res = {
    data: {
      // token data
      collateralTokenData,
      collateralDecimals,
      mTokenData,
      mTokenDecimals,

      // cauldron calls
      BORROW_OPENING_FEE: fromBitIntIfNotUndefined(BORROW_OPENING_FEE?.result, 5),
      COLLATERIZATION_RATE: fromBitIntIfNotUndefined(COLLATERIZATION_RATE?.result, 5),
      LIQUIDATION_MULTIPLIER: fromBitIntIfNotUndefined(LIQUIDATION_MULTIPLIER?.result, 5),
      accrueInfo:
        accrueInfo?.status === 'success'
          ? {
              lastAccrued: accrueInfo.result[0],
              feesEarned: fromBigInt(accrueInfo.result[1], mTokenDecimals),
              INTEREST_PER_SECOND: fromBigInt(accrueInfo.result[2], 18),
              apy: fromBigInt(accrueInfo.result[2], 18).multipliedBy(60 * 60 * 24 * 365.25),
            }
          : undefined,
      adapter: adapter?.result,
      collateral: collateral?.result,
      oracle: oracle?.result,
      borrowLimit: borrowLimit?.result
        ? {
            total: fromBigInt(borrowLimit.result[0], mTokenDecimals),
            borrowPartPerAddress: fromBigInt(borrowLimit.result[1], mTokenDecimals),
          }
        : undefined,
      totalCollateralShare: fromBitIntIfNotUndefined(totalCollateralShare?.result, collateralDecimals),
      totalBorrow: totalBorrow?.result ? fromRebase(totalBorrow.result, mTokenDecimals) : undefined,
      userBorrowPart: fromBitIntIfNotUndefined(userBorrowPart?.result, mTokenDecimals),
      exchangeRate: fromBitIntIfNotUndefined(exchangeRate?.result, 18 - mTokenDecimals + collateralDecimals),
      exchangeRateDecimals: 18 - mTokenDecimals + collateralDecimals,
      mToken: mToken?.result,

      // adapter calls
      adapter__totals: adapterCall__totals.data ? fromRebase(adapterCall__totals.data, collateralDecimals) : undefined,
      adapter__userShares: fromBitIntIfNotUndefined(adapterCall__userShares.data, collateralDecimals),
      adapter__userSharesInAsset: fromBitIntIfNotUndefined(adapterCall__userSharesInAsset.data, collateralDecimals),
    },

    // TODO: we may don't need all errors. use a single error prop.
    errors: {
      BORROW_OPENING_FEE: BORROW_OPENING_FEE?.error,
      COLLATERIZATION_RATE: COLLATERIZATION_RATE?.error,
      LIQUIDATION_MULTIPLIER: LIQUIDATION_MULTIPLIER?.error,
      accrueInfo: accrueInfo?.error,
      adapter: adapter?.error,
      collateral: collateral?.error,
      oracle: oracle?.error,
      borrowLimit: borrowLimit?.error,
      totalCollateralShare: totalCollateralShare?.error,
      totalBorrow: totalBorrow?.error,
      userBorrowPart: userBorrowPart?.error,
      exchangeRate: exchangeRate?.error,
      mToken: mToken?.error,
    },

    ...aggregatedResponse,

    // TODO: expose ethers contract instances if needed
  };

  return res;
}

// ----------------------------------------------------------------------------
// Write (send transaction)
// ----------------------------------------------------------------------------

export function useBorrowSendTransaction(
  cauldronAddress: `0x${string}`,
  amount: bigint,
  queryKeys?: QueryKey[],
  reset?: () => void | Promise<void>,
): {
  hash?: `0x${string}`;
  error?: Error | ReadContractErrorType | null;
  sendTransaction?: () => Promise<void>;
  status?: 'idle' | 'pending' | 'success' | 'error';
} {
  const config = useConfig();
  const queryClient = useQueryClient();

  const account = useAccount();
  const { chainId } = useContractList();

  const cauldronConfig = CauldronConfig(cauldronAddress, chainId);

  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const sendTransaction = async () => {
    try {
      await simulateContract(config, {
        ...cauldronConfig,
        functionName: 'borrow',
        args: [account.address ?? zeroAddress, amount],
      });
    } catch (error: any) {
      console.error('borrow error (eth_call)', error);
      // Don't show notification here - let the component handle it
      throw error; // Re-throw to let component handle it
    }

    await writeContractAsync({
      ...cauldronConfig,
      functionName: 'borrow',
      args: [account.address ?? zeroAddress, amount],
    })
      .then(async (hash) => {
        console.log('hash', hash);

        await waitForTransactionReceipt(config, { hash });
        await Promise.all(queryKeys?.map((queryKey) => queryClient.invalidateQueries({ queryKey })) ?? []);
        await reset?.();
      })
      .catch((error: any) => {
        console.error('borrow error', error);
        notificationService.error(
          'Borrow Failed',
          error?.message || 'Failed to execute borrow transaction',
          'Transaction',
        );
      });
  };

  return { hash, sendTransaction, error, status };
}

export function useRepaySendTransaction(
  cauldronAddress: `0x${string}`,
  amount: bigint,
  userBorrowPart?: bigint,
  totalBorrow?: RebaseBigNumber,
  mTokenDecimals: number = 8,
  queryKeys?: QueryKey[],
  reset?: () => void | Promise<void>,
): {
  hash?: `0x${string}`;
  error?: Error | ReadContractErrorType | null;
  sendTransaction?: () => Promise<void>;
  status?: 'idle' | 'pending' | 'success' | 'error';
} {
  const config = useConfig();
  const queryClient = useQueryClient();

  const account = useAccount();
  const { chainId } = useContractList();
  const cauldronConfig = CauldronConfig(cauldronAddress, chainId);

  const { data: hash, writeContractAsync, error, status } = useWriteContract();

  const totalBorrowBI = totalBorrow
    ? new Rebase(toBigInt(totalBorrow.elastic, mTokenDecimals), toBigInt(totalBorrow.base, mTokenDecimals))
    : undefined;

  let part = totalBorrowBI?.toBase(amount, true);

  if (part && userBorrowPart && part > userBorrowPart) {
    console.warn('part is greater than userBorrowPart, setting part to userBorrowPart');
    part = userBorrowPart;
  }

  const sendTransaction = async () => {
    if (!part) {
      throw new Error('Total borrow is not defined or invalid');
    }

    // Convert amount to part using totalBorrow

    try {
      await simulateContract(config, {
        ...cauldronConfig,
        functionName: 'repay',
        args: [account.address ?? zeroAddress, part],
      });
    } catch (error: any) {
      console.error('repay error (eth_call)', error);
      // Don't show notification here - let the component handle it
      throw error; // Re-throw to let component handle it
    }

    await writeContractAsync({
      ...cauldronConfig,
      functionName: 'repay',
      args: [account.address ?? zeroAddress, part],
    })
      .then(async (hash) => {
        console.log('hash', hash);

        await waitForTransactionReceipt(config, { hash });
        await Promise.all(queryKeys?.map((queryKey) => queryClient.invalidateQueries({ queryKey })) ?? []);
        await reset?.();
      })
      .catch((error: any) => {
        console.error('repay error', error);
        notificationService.error(
          'Repay Failed',
          error?.message || 'Failed to execute repay transaction',
          'Transaction',
        );
      });
  };

  return { hash, sendTransaction, error, status };
}
