import { ERC20Config } from '@/contracts';
import { TokenBalanceReturnType, useApproveSendTransaction } from '@/hooks';
import { CalidronDataReturnType, useRepaySendTransaction } from '@/hooks/cauldron';
import { formatTokenAmount, formatWithCommas, getDynamicPrecision, removeCommas, toBigInt } from '@/lib/convert';
import { useNotifications } from '@/services/notification';

import { parseUnits, zeroAddress } from 'viem';
import { useAccount, useReadContract } from 'wagmi';

import BigNumber from 'bignumber.js';
import React, { useCallback, useEffect, useState } from 'react';

import { StrategyInfo, UserPosition } from '../types';

interface RepayTabProps {
  isConnected: boolean;
  cauldronAddress: string;
  userBorrowAmount: string;
  debtBalance: string;
  strategyInfo: StrategyInfo;
  userPosition?: UserPosition;
  cauldronData?: CalidronDataReturnType;
  mBTCBalance?: TokenBalanceReturnType;
  mBTCToken?: {
    address?: string;
  };
  tokenList?: Array<{ symbol: string }>;
  prices: Map<string, number>;
}

const RepayTab: React.FC<RepayTabProps> = ({
  isConnected,
  cauldronAddress,
  userBorrowAmount,
  debtBalance,
  userPosition,
  strategyInfo,
  cauldronData,
  mBTCBalance,
  mBTCToken,
  tokenList,
  prices,
}) => {
  const { notify } = useNotifications();
  const [repayAmount, setRepayAmount] = useState('');
  const [repayError, setRepayError] = useState('');
  const [repayAmountBigInt, setRepayAmountBigInt] = useState(0n);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRepayApproved, setIsRepayApproved] = useState(false);

  const mBTCAddress = mBTCToken?.address || cauldronData?.data?.mTokenData?.address || zeroAddress;

  // Check mBTC allowance for repay
  const { data: mBTCAllowance, queryKey: mBTCAllowanceQueryKey } = useReadContract({
    ...ERC20Config(mBTCAddress),
    functionName: 'allowance',
    args: [useAccount().address || zeroAddress, (cauldronAddress as `0x${string}`) || zeroAddress],
  });

  // Setup approval transaction for mBTC
  const mBTCApproveTx = useApproveSendTransaction(
    mBTCAddress,
    (cauldronAddress as `0x${string}`) || zeroAddress,
    repayAmountBigInt,
  );

  // Setup repay transaction
  const repayTx = useRepaySendTransaction(
    cauldronAddress as `0x${string}`,
    repayAmountBigInt,
    cauldronData?.data?.userBorrowPart?.isGreaterThan(0) && cauldronData?.data?.mTokenData?.decimals !== undefined
      ? toBigInt(cauldronData.data.userBorrowPart, cauldronData.data.mTokenData.decimals)
      : undefined,
    cauldronData?.data?.totalBorrow,
    cauldronData?.data?.mTokenData?.decimals || 8,
    [
      mBTCAllowanceQueryKey,
      ...(mBTCBalance?.queryKey ? [mBTCBalance.queryKey] : []),
      ...(cauldronData?.queryKeys ?? []),
    ],
    () => {
      // Clear form after successful repay
      setRepayAmount('');
      setRepayError('');
      setRepayAmountBigInt(0n);
      setIsProcessing(false);
      // Success notification
      notify.repay(`${repayAmount}`, cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken);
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
    if (repayAmount) {
      const parsed = parseDebtAmount(repayAmount);
      setRepayAmountBigInt(parsed);
    } else {
      setRepayAmountBigInt(0n);
    }
  }, [repayAmount, parseDebtAmount]);

  // Check if mBTC is approved for repay
  useEffect(() => {
    if (mBTCAllowance !== undefined && repayAmountBigInt > 0n) {
      setIsRepayApproved(mBTCAllowance >= repayAmountBigInt);
    }
  }, [mBTCAllowance, repayAmountBigInt]);

  const handleMaxRepay = useCallback(() => {
    // Use BigNumber values directly for better precision
    if (cauldronData?.data?.userBorrowPart && cauldronData?.data?.totalBorrow && mBTCBalance?.balance) {
      // Calculate user's actual borrow amount with full precision
      const userBorrowBigNumber = cauldronData.data.totalBorrow.toElastic(cauldronData.data.userBorrowPart, false);
      const walletBigNumber = mBTCBalance.balance;

      // Use BigNumber.minimum for precise comparison
      const maxRepayBigNumber = BigNumber.minimum(userBorrowBigNumber, walletBigNumber);

      // Format with appropriate precision based on value size
      if (maxRepayBigNumber.isGreaterThan(0)) {
        // Get dynamic precision for mBTC
        const precision = getDynamicPrecision(maxRepayBigNumber, strategyInfo.debtToken, tokenList);
        // Format without commas first, then add them
        const formatted = maxRepayBigNumber.toFixed(precision);
        setRepayAmount(formatWithCommas(formatted));
      }
    } else {
      // Fallback to parsed values if BigNumber data not available
      const userBorrowAmountParsed = parseFloat(userBorrowAmount.replace(/,/g, ''));
      const walletBalance = parseFloat(debtBalance.replace(/,/g, ''));
      const maxRepay = Math.min(userBorrowAmountParsed, walletBalance);
      if (maxRepay > 0) {
        // Use dynamic precision even for fallback
        const maxRepayBigNumber = BigNumber(maxRepay);
        const precision = getDynamicPrecision(maxRepayBigNumber, strategyInfo.debtToken, tokenList);
        setRepayAmount(formatWithCommas(maxRepay.toFixed(precision)));
      }
    }
  }, [
    cauldronData?.data?.userBorrowPart,
    cauldronData?.data?.totalBorrow,
    mBTCBalance?.balance,
    userBorrowAmount,
    debtBalance,
    strategyInfo.debtToken,
    tokenList,
  ]);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      // Remove commas for validation
      const cleanValue = removeCommas(value);

      // Allow only numbers and a single decimal point
      if (cleanValue === '' || /^\d*\.?\d*$/.test(cleanValue)) {
        // Format with commas for display
        const formattedValue = cleanValue === '' ? '' : formatWithCommas(cleanValue);
        setRepayAmount(formattedValue);

        // Validate against user's borrowed amount
        if (cleanValue !== '') {
          const inputValue = parseFloat(cleanValue);
          const userBorrowAmountParsed = parseFloat(userBorrowAmount.replace(/,/g, ''));
          if (!isNaN(inputValue) && !isNaN(userBorrowAmountParsed) && inputValue > userBorrowAmountParsed) {
            setRepayError(
              `Please enter an amount that is ${userBorrowAmount} ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken} or less.`,
            );
          } else {
            setRepayError('');
          }
        } else {
          setRepayError('');
        }
      }
    },
    [userBorrowAmount],
  );

  const handleRepay = useCallback(async () => {
    if (!repayAmount || repayError) return;

    // Validate amount
    const cleanAmount = removeCommas(repayAmount);
    const repayValue = parseFloat(cleanAmount);
    if (isNaN(repayValue) || repayValue <= 0) {
      notify.error('Invalid Amount', 'Please enter a valid repay amount');
      return;
    }

    // Check balance
    const maxRepay = parseFloat(debtBalance.replace(/,/g, ''));
    if (repayValue > maxRepay) {
      notify.error(
        'Insufficient Balance',
        `Repay amount exceeds your ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken} balance of ${debtBalance} ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}`,
      );
      return;
    }

    setIsProcessing(true);

    try {
      if (!isRepayApproved) {
        // Need to approve mBTC first
        console.log('Approving mBTC spend...');
        notify.transactionPending(
          'Approval',
          `Approving ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken} spending...`,
        );
        await mBTCApproveTx.sendTransaction();

        // After approval, invalidate queries to refresh approval status
        await new Promise((resolve) => setTimeout(resolve, 2000));

        notify.success(
          'Approved',
          `${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken} spending approved`,
          'Approval',
        );

        // The useEffect will update isRepayApproved automatically after queries refresh
        setIsProcessing(false);
      } else {
        // Proceed with repay
        console.log('Repaying...');
        notify.transactionPending(
          'Repay',
          `Repaying ${repayAmount} ${cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}...`,
        );
        await repayTx.sendTransaction?.();
        // The transaction callback handles the rest
      }
    } catch (error: any) {
      console.error('Transaction failed:', error);
      notify.transactionError(
        isRepayApproved ? 'Repay' : 'Approval',
        error?.message || 'Transaction failed. Please try again.',
      );
      setIsProcessing(false);
    }
  }, [repayAmount, repayError, debtBalance, isRepayApproved, notify, mBTCApproveTx, repayTx]);

  return (
    <>
      {/* Repay Amount Section */}
      <div className="flex flex-col gap-4 w-full">
        <span className="font-inter font-normal text-base text-white">Repay Amount</span>

        {/* mBTC Input Card */}
        <div
          className={`flex flex-row items-center justify-between p-6 bg-white/5 rounded-2xl border ${
            repayError ? 'border-red-500/95' : 'border-white/10'
          }`}
        >
          <div className="flex flex-col gap-2 flex-1">
            <input
              type="text"
              value={repayAmount}
              onChange={handleAmountChange}
              placeholder="0.0"
              className="bg-transparent text-white text-3xl font-medium font-inter placeholder-white/30 focus:outline-none w-full"
            />
            <span className="font-inter font-normal text-sm text-white/40">
              {(() => {
                if (!repayAmount) return '$0';
                const cleanAmount = removeCommas(repayAmount);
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

            {/* max repay amount button */}
            <button
              className="font-inter font-normal text-sm text-white/60 hover:text-white/80 transition-colors cursor-pointer text-right"
              onClick={handleMaxRepay}
            >
              {userBorrowAmount} {cauldronData?.data?.mTokenData?.symbol || strategyInfo.debtToken}
            </button>
          </div>
        </div>
        {repayError && <span className="font-inter font-normal text-base text-red-500/95">{repayError}</span>}
      </div>

      {/* To Repay Section */}
      <div className="flex flex-col gap-4 w-full mt-4">
        <span className="font-inter font-normal text-base text-white">Debt Status</span>

        <div className="flex flex-col gap-3">
          {/* mBTC Balance Before */}
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">{strategyInfo.debtToken} Balance</span>
            <span className="font-inter font-normal text-base text-white">
              {debtBalance} {strategyInfo.debtToken}
            </span>
          </div>

          {/* mBTC Balance After */}
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">
              {strategyInfo.debtToken} Balance After
            </span>
            <span className="font-inter font-normal text-base text-white">
              {(() => {
                const currentBalance = parseFloat(debtBalance.replace(/,/g, ''));
                const repay = repayAmount ? parseFloat(removeCommas(repayAmount)) : 0;
                const remaining = Math.max(0, currentBalance - repay);
                return `${formatTokenAmount(remaining.toString(), strategyInfo.debtToken, { tokenList })} ${strategyInfo.debtToken}`;
              })()}
            </span>
          </div>

          {/* Divider */}
          <div className="w-full h-px bg-white/10 my-1"></div>

          {/* Current Debt */}
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">Current Debt</span>
            <span className="font-inter font-normal text-base text-white">
              {userPosition?.debtBorrowed || `0.0 ${strategyInfo.debtToken}`}
            </span>
          </div>

          {/* Remaining Debt After */}
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">Debt After Repay</span>
            <span className="font-inter font-normal text-base text-white">
              {(() => {
                if (!userPosition || !repayAmount) return userPosition?.debtBorrowed || `0.0 ${strategyInfo.debtToken}`;
                const currentDebt = parseFloat(userPosition.debtBorrowed.split(' ')[0]);
                const repay = parseFloat(removeCommas(repayAmount));
                const remaining = Math.max(0, currentDebt - repay);
                return `${formatTokenAmount(remaining.toString(), strategyInfo.debtToken, { tokenList })} ${strategyInfo.debtToken}`;
              })()}
            </span>
          </div>
        </div>
      </div>

      <button
        className={`flex flex-row justify-center items-center px-5 py-3 gap-2.5 w-full h-14 rounded-xl border-none cursor-pointer font-inter font-medium text-lg leading-[150%] transition-all duration-300 mt-6 ${
          !repayAmount || !isConnected || isProcessing || !userPosition || repayError
            ? 'bg-white/15 text-white/40 cursor-not-allowed opacity-50'
            : 'bg-white text-black hover:bg-white/90'
        }`}
        onClick={handleRepay}
        disabled={!repayAmount || !isConnected || isProcessing || !userPosition || !!repayError}
      >
        {isProcessing
          ? 'Processing...'
          : !isConnected
            ? 'Connect Wallet'
            : !userPosition || parseFloat(userPosition.debtBorrowed.split(' ')[0]) === 0
              ? 'No Debt'
              : !repayAmount
                ? 'Enter Amount'
                : !isRepayApproved
                  ? 'Approve'
                  : 'Repay'}
      </button>
    </>
  );
};

export default RepayTab;
