import {
  CalidronDataReturnType,
  TokenBalanceReturnType,
  useCreateAccountSendTransaction,
  useRedeemSendTransaction,
} from '@/hooks';
import { calculateCollateralRatio } from '@/lib/calc';
import { formatWithCommas, removeCommas } from '@/lib/convert';
import { useNotifications } from '@/services/notification';

import { parseUnits, zeroAddress } from 'viem';

import BigNumber from 'bignumber.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { StrategyInfo, UserPosition } from '../types';

interface WithdrawTabProps {
  isConnected: boolean;
  lendingAccountAddress?: string;
  adapterAddress: string;
  collateralTokenBalance: TokenBalanceReturnType; // Token balance query result
  strategyInfo: StrategyInfo;
  userPosition?: UserPosition;
  cauldronData?: CalidronDataReturnType;
  prices: Map<string, number>;
}

const WithdrawTab: React.FC<WithdrawTabProps> = ({
  isConnected,
  lendingAccountAddress,
  adapterAddress,
  collateralTokenBalance,
  strategyInfo,
  userPosition,
  cauldronData,
  prices,
}) => {
  const { notify } = useNotifications();
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawAmountBigInt, setWithdrawAmountBigInt] = useState(0n);
  const [isProcessing, setIsProcessing] = useState(false);
  const createAccountTx = useCreateAccountSendTransaction();

  const collateralAddress = useMemo(() => {
    return cauldronData?.data?.collateralTokenData?.address || zeroAddress;
  }, [cauldronData]);

  // Setup withdraw transaction
  const redeemTx = useRedeemSendTransaction(
    adapterAddress as `0x${string}`,
    collateralAddress as `0x${string}`,
    withdrawAmountBigInt,
    [collateralTokenBalance.queryKey, ...(cauldronData?.queryKeys ?? [])],
    () => {
      // Clear form after successful withdrawal
      setWithdrawAmount('');
      setWithdrawError('');
      setWithdrawAmountBigInt(0n);
      setIsProcessing(false);
      // Success notification
      notify.withdraw('withdraw', cauldronData?.data?.collateralTokenData?.symbol || '');
    },
  );

  // Parse amount to BigInt
  const parseCollateralAmount = useCallback(
    (amount: string) => {
      if (!amount || !cauldronData?.data?.collateralTokenData?.decimals) return 0n;
      try {
        const cleanAmount = removeCommas(amount);
        return parseUnits(cleanAmount, cauldronData.data.collateralTokenData.decimals);
      } catch {
        return 0n;
      }
    },
    [cauldronData?.data?.collateralTokenData?.decimals],
  );

  // Update BigInt when amount changes
  useEffect(() => {
    if (withdrawAmount) {
      const parsed = parseCollateralAmount(withdrawAmount);
      setWithdrawAmountBigInt(parsed);
    } else {
      setWithdrawAmountBigInt(0n);
    }
  }, [withdrawAmount, parseCollateralAmount]);

  const handleMaxWithdraw = useCallback(() => {
    // Set to user's total shares
    if (userPosition?.availableToWithdraw) {
      const shares = userPosition.availableToWithdraw.split(' ')[0];
      // Remove commas from formatted number and reformat
      const cleanShares = shares.replace(/,/g, '');
      setWithdrawAmount(formatWithCommas(cleanShares));
    }
  }, [userPosition?.availableToWithdraw]);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      // Remove commas for validation
      const cleanValue = removeCommas(value);

      // Allow only numbers and a single decimal point
      if (cleanValue === '' || /^\d*\.?\d*$/.test(cleanValue)) {
        // Format with commas for display
        const formattedValue = cleanValue === '' ? '' : formatWithCommas(cleanValue);
        setWithdrawAmount(formattedValue);

        // Validate against available shares
        if (cleanValue !== '' && userPosition?.availableToWithdraw) {
          const inputValue = parseFloat(cleanValue);
          const availableShares = parseFloat(userPosition.availableToWithdraw.replace(/[^\d.]/g, ''));
          if (!isNaN(inputValue) && !isNaN(availableShares) && inputValue > availableShares) {
            setWithdrawError(`Please enter an amount that is ${userPosition.availableToWithdraw} or less.`);
          } else {
            setWithdrawError('');
          }
        } else {
          setWithdrawError('');
        }
      }
    },
    [userPosition?.availableToWithdraw],
  );

  const handleWithdraw = useCallback(async () => {
    // Check if we need to create an account first
    if (!lendingAccountAddress || lendingAccountAddress === zeroAddress) {
      setIsProcessing(true);
      try {
        console.log('Creating lending account...');
        notify.transactionPending('Account Creation', 'Creating your lending account...');
        await createAccountTx.sendTransaction();
        // Wait for account creation to complete
        await new Promise((resolve) => setTimeout(resolve, 3000));
        notify.success('Account Created', 'Your lending account has been created successfully', 'Account');
        setIsProcessing(false);
        return;
      } catch (error: any) {
        console.error('Account creation failed:', error);
        notify.transactionError('Account Creation', error?.message || 'Failed to create lending account');
        setIsProcessing(false);
        return;
      }
    }

    if (!withdrawAmount || withdrawError) return;

    // Validate amount
    const cleanAmount = removeCommas(withdrawAmount);
    const withdrawValue = parseFloat(cleanAmount);
    if (isNaN(withdrawValue) || withdrawValue <= 0) {
      notify.error('Invalid Amount', 'Please enter a valid withdrawal amount');
      return;
    }

    // Check available to withdraw
    if (userPosition?.availableToWithdraw) {
      const maxWithdraw = parseFloat(userPosition.availableToWithdraw.split(' ')[0].replace(/,/g, ''));
      if (withdrawValue > maxWithdraw) {
        notify.error(
          'Insufficient Shares',
          `Withdrawal amount exceeds your available shares of ${userPosition.availableToWithdraw}`,
        );
        return;
      }
    }

    setIsProcessing(true);

    try {
      console.log('Withdrawing...');
      notify.transactionPending(
        'Withdraw',
        `Withdrawing ${withdrawAmount} ${cauldronData?.data?.collateralTokenData?.symbol || ''}...`,
      );
      await redeemTx.sendTransaction();
      // The transaction callback handles the rest
    } catch (error: any) {
      console.error('Transaction failed:', error);
      notify.transactionError('Withdraw', error?.message || 'Transaction failed. Please try again.');
      setIsProcessing(false);
    }
  }, [
    withdrawAmount,
    withdrawError,
    userPosition,
    notify,
    cauldronData,
    redeemTx,
    lendingAccountAddress,
    createAccountTx,
  ]);

  return (
    <>
      {/* Withdraw Amount Section */}
      <div className="flex flex-col gap-4 w-full">
        <span className="font-inter font-normal text-base text-white">Withdraw Amount</span>

        {/* Shares Input Card */}
        <div
          className={`flex flex-row items-center justify-between p-6 bg-white/5 rounded-2xl border ${
            withdrawError ? 'border-red-500/95' : 'border-white/10'
          }`}
        >
          <div className="flex flex-col gap-2 flex-1">
            <input
              type="text"
              value={withdrawAmount}
              onChange={handleAmountChange}
              placeholder="0.0"
              className="bg-transparent text-white text-3xl font-medium font-inter placeholder-white/30 focus:outline-none w-full"
            />
            <span className="font-inter font-normal text-sm text-white/40">
              {(() => {
                if (!withdrawAmount) return '$0';
                const cleanAmount = removeCommas(withdrawAmount);
                const amount = parseFloat(cleanAmount);
                if (isNaN(amount) || amount === 0) return '$0';

                // Get price directly using the collateral symbol
                const collateralSymbol = cauldronData?.data?.collateralTokenData?.symbol;
                const price = collateralSymbol ? prices.get(collateralSymbol) : undefined;
                if (!price) return '$0';

                const usdValue = BigNumber(amount).multipliedBy(price);
                return `$${usdValue.toFormat(2)}`;
              })()}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex flex-row items-center gap-2">
              <span className="font-inter font-medium text-xl text-white">
                {cauldronData?.data?.collateralTokenData?.symbol}
              </span>
              {cauldronData?.data?.collateralTokenData?.logoUrl ? (
                <img
                  src={cauldronData.data.collateralTokenData.logoUrl}
                  alt={cauldronData.data.collateralTokenData.symbol}
                  className="w-6 h-6 rounded-full"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
              ) : null}
              <div
                className={`w-6 h-6 bg-white/20 rounded-full ${cauldronData?.data?.collateralTokenData?.logoUrl ? 'hidden' : ''}`}
              ></div>
            </div>

            {/* max withdrawable amount button */}
            <button
              className="font-inter font-normal text-sm text-white/60 hover:text-white/80 transition-colors cursor-pointer text-right"
              onClick={handleMaxWithdraw}
            >
              {userPosition?.availableToWithdraw || `0 ${cauldronData?.data?.collateralTokenData?.symbol}`}
            </button>
          </div>
        </div>
        {withdrawError && <span className="font-inter font-normal text-base text-red-500/95">{withdrawError}</span>}
      </div>

      {/* To Receive Section */}
      <div className="flex flex-col gap-4 w-full mt-4">
        <span className="font-inter font-normal text-base text-white">To Receive</span>

        <div className="flex flex-col gap-3">
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">Collateral Amount</span>
            <span className="font-inter font-normal text-base text-white">
              {withdrawAmount
                ? `${parseFloat(removeCommas(withdrawAmount)).toFixed(6)} ${strategyInfo.collateralToken}`
                : `0 ${strategyInfo.collateralToken}`}
            </span>
          </div>
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">Collateral Ratio After</span>
            <span className="font-inter font-normal text-base text-white">
              {(() => {
                if (!userPosition || !withdrawAmount || !cauldronData?.data?.adapter__userSharesInAsset) return '0%';
                const exchangeRate = cauldronData.data.exchangeRate;
                const userCollateral = cauldronData.data.adapter__userSharesInAsset;
                const userBorrowPart = cauldronData.data.userBorrowPart;
                const totalBorrow = cauldronData.data.totalBorrow;
                const userBorrowAmount =
                  userBorrowPart && totalBorrow && !userBorrowPart.isZero()
                    ? totalBorrow.toElastic(userBorrowPart, false)
                    : BigNumber(0);

                if (!userCollateral || !userBorrowPart || !exchangeRate) return '0%';

                // Calculate collateral ratio: debt / (collateral value)
                // Convert collateral to value using exchange rate
                const collateralRatio = calculateCollateralRatio(
                  userCollateral.minus(withdrawAmount),
                  userBorrowAmount,
                  exchangeRate,
                );

                return userBorrowAmount.isZero() ? '0%' : `${collateralRatio.toFixed(2)}%`;
              })()}
            </span>
          </div>
        </div>
      </div>

      <button
        className={`flex flex-row justify-center items-center px-5 py-3 gap-2.5 w-full h-14 rounded-xl border-none cursor-pointer font-inter font-medium text-lg leading-[150%] transition-all duration-300 mt-6 ${
          !withdrawAmount || !isConnected || !lendingAccountAddress || isProcessing || !userPosition || withdrawError
            ? 'bg-white/15 text-white/40 cursor-not-allowed opacity-50'
            : 'bg-white text-black hover:bg-white/90'
        }`}
        onClick={handleWithdraw}
        disabled={
          !withdrawAmount || !isConnected || !lendingAccountAddress || isProcessing || !userPosition || !!withdrawError
        }
      >
        {isProcessing
          ? 'Processing...'
          : !isConnected
            ? 'Connect Wallet'
            : !lendingAccountAddress || lendingAccountAddress === zeroAddress
              ? 'Create Lending Account'
              : !userPosition
                ? 'No Position'
                : !withdrawAmount
                  ? 'Enter Amount'
                  : 'Withdraw'}
      </button>
    </>
  );
};

export default WithdrawTab;
