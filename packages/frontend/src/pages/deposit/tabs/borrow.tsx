import { TokenBalanceReturnType } from '@/hooks';
import { CalidronDataReturnType, useBorrowSendTransaction } from '@/hooks/cauldron';
import { formatWithCommas, removeCommas } from '@/lib/convert';
import { useNotifications } from '@/services/notification';

import { parseUnits } from 'viem';

import BigNumber from 'bignumber.js';
import React, { useCallback, useEffect, useState } from 'react';

import { StrategyInfo, UserPosition } from '../types';

interface BorrowTabProps {
  isConnected: boolean;
  cauldronAddress: string;
  strategyInfo: StrategyInfo;
  userPosition?: UserPosition;
  mBTCBalance: TokenBalanceReturnType; // Token balance query result
  cauldronData?: CalidronDataReturnType;
  prices: Map<string, number>;
}

const BorrowTab: React.FC<BorrowTabProps> = ({
  isConnected,
  cauldronAddress,
  strategyInfo,
  userPosition,
  mBTCBalance,
  cauldronData,
  prices,
}) => {
  const { notify } = useNotifications();
  const [borrowAmount, setBorrowAmount] = useState('');
  const [borrowError, setBorrowError] = useState('');
  const [borrowAmountBigInt, setBorrowAmountBigInt] = useState(0n);
  const [isProcessing, setIsProcessing] = useState(false);

  // Setup borrow transaction
  const borrowTx = useBorrowSendTransaction(
    cauldronAddress as `0x${string}`,
    borrowAmountBigInt,
    [mBTCBalance.queryKey, ...(cauldronData?.queryKeys ?? [])],
    () => {
      // Clear form after successful borrow
      setBorrowAmount('');
      setBorrowError('');
      setBorrowAmountBigInt(0n);
      setIsProcessing(false);
      // Success notification
      notify.borrow('borrow', cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken);
    },
  );

  // Parse amount to BigInt
  const parseDebtAmount = useCallback(
    (amount: string) => {
      if (!amount || !cauldronData?.data?.mTokenData?.decimals) return 0n;
      try {
        const cleanAmount = removeCommas(amount);
        return parseUnits(cleanAmount, cauldronData.data.mTokenData.decimals);
      } catch {
        return 0n;
      }
    },
    [cauldronData?.data?.mTokenData?.decimals],
  );

  // Update BigInt when amount changes
  useEffect(() => {
    if (borrowAmount) {
      const parsed = parseDebtAmount(borrowAmount);
      setBorrowAmountBigInt(parsed);
    } else {
      setBorrowAmountBigInt(0n);
    }
  }, [borrowAmount, parseDebtAmount]);

  const handleMaxBorrow = useCallback(() => {
    if (userPosition?.availableToBorrow) {
      const maxBorrow = userPosition.availableToBorrow.split(' ')[0];
      // Remove commas from formatted number and reformat
      const cleanBorrow = maxBorrow.replace(/,/g, '');
      setBorrowAmount(formatWithCommas(cleanBorrow));
    }
  }, [userPosition?.availableToBorrow]);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      // Remove commas for validation
      const cleanValue = removeCommas(value);

      // Allow only numbers and a single decimal point
      if (cleanValue === '' || /^\d*\.?\d*$/.test(cleanValue)) {
        // Format with commas for display
        const formattedValue = cleanValue === '' ? '' : formatWithCommas(cleanValue);
        setBorrowAmount(formattedValue);

        // Validate against available to borrow
        if (cleanValue !== '' && userPosition?.availableToBorrow) {
          const inputValue = parseFloat(cleanValue);
          const maxBorrow = parseFloat(userPosition.availableToBorrow.split(' ')[0].replace(/,/g, ''));
          if (!isNaN(inputValue) && !isNaN(maxBorrow) && inputValue > maxBorrow) {
            setBorrowError(
              `Please enter an amount that is ${userPosition.availableToBorrow.split(' ')[0]} ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken} or less.`,
            );
          } else {
            setBorrowError('');
          }
        } else {
          setBorrowError('');
        }
      }
    },
    [userPosition?.availableToBorrow],
  );

  const handleBorrow = useCallback(async () => {
    if (!borrowAmount || borrowError) return;

    // Validate amount
    const cleanAmount = removeCommas(borrowAmount);
    const borrowValue = parseFloat(cleanAmount);
    if (isNaN(borrowValue) || borrowValue <= 0) {
      notify.error('Invalid Amount', 'Please enter a valid borrow amount');
      return;
    }

    // Check available to borrow
    if (userPosition?.availableToBorrow) {
      const maxBorrow = parseFloat(userPosition.availableToBorrow.split(' ')[0].replace(/,/g, ''));
      if (borrowValue > maxBorrow) {
        notify.error(
          'Exceeds Available',
          `Borrow amount exceeds your available limit of ${userPosition.availableToBorrow}`,
        );
        return;
      }
    }

    setIsProcessing(true);

    try {
      console.log('Borrowing...');
      notify.transactionPending(
        'Borrow',
        `Borrowing ${borrowAmount} ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}...`,
      );
      await borrowTx.sendTransaction?.();
      // The transaction callback handles the rest
    } catch (error: any) {
      console.error('Transaction failed:', error);
      notify.transactionError('Borrow', error?.message || 'Transaction failed. Please try again.');
      setIsProcessing(false);
    }
  }, [borrowAmount, borrowError, userPosition, notify, borrowTx]);

  return (
    <>
      {/* Borrow Amount Section */}
      <div className="flex flex-col gap-4 w-full">
        <span className="font-inter font-normal text-base text-white">Borrow Amount</span>

        {/* mBTC Input Card */}
        <div
          className={`flex flex-row items-center justify-between p-6 bg-white/5 rounded-2xl border ${
            borrowError ? 'border-red-500/95' : 'border-white/10'
          }`}
        >
          <div className="flex flex-col gap-2 flex-1">
            <input
              type="text"
              value={borrowAmount}
              onChange={handleAmountChange}
              placeholder="0.0"
              className="bg-transparent text-white text-3xl font-medium font-inter placeholder-white/30 focus:outline-none w-full"
            />
            <span className="font-inter font-normal text-sm text-white/40">
              {(() => {
                if (!borrowAmount) return '$0';
                const cleanAmount = removeCommas(borrowAmount);
                const amount = parseFloat(cleanAmount);
                if (isNaN(amount) || amount === 0) return '$0';

                // Use mBTC price directly (usePrices maps it to BTC internally)
                const price = prices.get('mBTC');
                if (!price) return '$0';

                const usdValue = BigNumber(amount).multipliedBy(price);
                return `$${usdValue.toFormat(2)}`;
              })()}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex flex-row items-center gap-2">
              <span className="font-inter font-medium text-xl text-white">
                {cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}
              </span>
              {cauldronData?.data?.mTokenData?.logoUrl ? (
                <img
                  src={cauldronData.data.mTokenData.logoUrl}
                  alt={cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}
                  className="w-6 h-6 rounded-full"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
              ) : null}
              <div
                className={`w-6 h-6 bg-white/20 rounded-full ${cauldronData?.data?.mTokenData?.logoUrl ? 'hidden' : ''}`}
              ></div>
            </div>

            {/* max borrow amount button */}
            <button
              className="font-inter font-normal text-sm text-white/60 hover:text-white/80 transition-colors cursor-pointer text-right"
              onClick={handleMaxBorrow}
            >
              {userPosition?.availableToBorrow ||
                `0.0 ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}`}
            </button>
          </div>
        </div>
        {borrowError && <span className="font-inter font-normal text-base text-red-500/95">{borrowError}</span>}
      </div>

      {/* To Receive Section */}
      <div className="flex flex-col gap-4 w-full mt-4">
        <span className="font-inter font-normal text-base text-white">To Receive</span>

        <div className="flex flex-col gap-3">
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">
              {cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}
            </span>
            <span className="font-inter font-normal text-base text-white">
              {borrowAmount
                ? `${parseFloat(removeCommas(borrowAmount)).toFixed(6)} ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}`
                : `0 ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}`}
            </span>
          </div>
        </div>
      </div>

      <button
        className={`flex flex-row justify-center items-center px-5 py-3 gap-2.5 w-full h-14 rounded-xl border-none cursor-pointer font-inter font-medium text-lg leading-[150%] transition-all duration-300 mt-6 ${
          !borrowAmount || !isConnected || !userPosition || isProcessing || borrowError
            ? 'bg-white/15 text-white/40 cursor-not-allowed opacity-50'
            : 'bg-white text-black hover:bg-white/90'
        }`}
        onClick={handleBorrow}
        disabled={!borrowAmount || !isConnected || !userPosition || isProcessing || !!borrowError}
      >
        {isProcessing
          ? 'Processing...'
          : !isConnected
            ? 'Connect Wallet'
            : !userPosition
              ? 'Deposit Collateral First'
              : !borrowAmount
                ? 'Enter Amount'
                : 'Borrow'}
      </button>
    </>
  );
};

export default BorrowTab;
