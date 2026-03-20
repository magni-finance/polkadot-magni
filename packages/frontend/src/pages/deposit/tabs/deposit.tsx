import TokenSelector from '@/components/TokenSelector';
import { AdapterConfig, ERC20Config } from '@/contracts';
import {
  CalidronDataReturnType,
  TokenBalanceReturnType,
  useApproveSendTransaction,
  useCreateAccountSendTransaction,
  useDepositSendTransaction,
  useTokenBalance,
} from '@/hooks';
import { formatWithCommas, removeCommas } from '@/lib/convert';
import { TokenMetadataType } from '@/network/types';
import { useNotifications } from '@/services/notification';

import { formatUnits, parseUnits, zeroAddress } from 'viem';
import { useAccount, useReadContract } from 'wagmi';

import BigNumber from 'bignumber.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { StrategyInfo, UserPosition } from '../types';

interface DepositTabProps {
  collateralBalance: string;
  collateralTokenBalance: TokenBalanceReturnType; // Token balance query result
  isConnected: boolean;
  lendingAccountAddress?: string;
  adapterAddress: string;
  strategyInfo: StrategyInfo;
  userPosition?: UserPosition;
  cauldronData?: CalidronDataReturnType;
  prices: Map<string, number>;
  availableCollateralTokens?: TokenMetadataType[]; // Available collateral tokens for this cauldron
  selectedCollateralToken: TokenMetadataType | null;
  setSelectedCollateralToken: (token: TokenMetadataType | null) => void;
}

const DepositTab: React.FC<DepositTabProps> = ({
  collateralBalance,
  collateralTokenBalance,
  isConnected,
  lendingAccountAddress,
  adapterAddress,
  strategyInfo,
  cauldronData,
  prices,
  availableCollateralTokens,
  selectedCollateralToken,
  setSelectedCollateralToken,
}) => {
  const { notify } = useNotifications();
  const [depositAmount, setDepositAmount] = useState('');
  const [depositError, setDepositError] = useState('');
  const [depositAmountBigInt, setDepositAmountBigInt] = useState(0n);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const createAccountTx = useCreateAccountSendTransaction();

  // Initialize selected token if not set
  useEffect(() => {
    if (!selectedCollateralToken && (availableCollateralTokens?.[0] || cauldronData?.data?.collateralTokenData)) {
      setSelectedCollateralToken(availableCollateralTokens?.[0] || cauldronData?.data?.collateralTokenData || null);
    }
  }, [
    selectedCollateralToken,
    availableCollateralTokens,
    cauldronData?.data?.collateralTokenData,
    setSelectedCollateralToken,
  ]);

  // Get balance for selected token
  const selectedTokenBalance = useTokenBalance(selectedCollateralToken?.address || zeroAddress);

  // Use selected token address or fallback to default
  const collateralAddress = useMemo(() => {
    return selectedCollateralToken?.address || cauldronData?.data?.collateralTokenData?.address || zeroAddress;
  }, [selectedCollateralToken, cauldronData]);

  // Check approval status - will re-fetch when collateralAddress changes
  const {
    data: allowance,
    queryKey: allowanceQueryKey,
    refetch: refetchAllowance,
  } = useReadContract({
    ...ERC20Config(collateralAddress),
    functionName: 'allowance',
    args: [useAccount().address || zeroAddress, (lendingAccountAddress as `0x${string}`) || zeroAddress],
    // Query will automatically refetch when collateralAddress changes
  });

  // Calculate shares to receive using convertToShares
  const { data: sharesToReceive } = useReadContract({
    ...AdapterConfig(adapterAddress),
    functionName: 'convertToShares',
    args: [collateralAddress, depositAmountBigInt],
    query: {
      // Only query when we have a valid deposit amount
      enabled: depositAmountBigInt > 0n && !!adapterAddress && adapterAddress !== zeroAddress,
    },
  });

  // Setup approval transaction
  const approveTx = useApproveSendTransaction(
    collateralAddress,
    (lendingAccountAddress as `0x${string}`) || zeroAddress,
    depositAmountBigInt,
  );

  // Setup deposit transaction
  const depositTx = useDepositSendTransaction(
    adapterAddress as `0x${string}`,
    collateralAddress as `0x${string}`,
    depositAmountBigInt,
    [allowanceQueryKey, collateralTokenBalance.queryKey, ...(cauldronData?.queryKeys ?? [])],
    () => {
      // Clear form after successful deposit
      setDepositAmount('');
      setDepositError('');
      setDepositAmountBigInt(0n);
      setIsProcessing(false);
      // Success notification
      notify.deposit(
        'deposit',
        selectedCollateralToken?.symbol || cauldronData?.data?.collateralTokenData?.symbol || '',
        'Successfully deposited to strategy',
      );
    },
  );

  // Parse amount to BigInt using selected token decimals
  const parseCollateralAmount = useCallback(
    (amount: string) => {
      if (!amount || !selectedCollateralToken?.decimals) return 0n;
      try {
        const cleanAmount = removeCommas(amount);
        return parseUnits(cleanAmount, selectedCollateralToken.decimals);
      } catch {
        return 0n;
      }
    },
    [selectedCollateralToken?.decimals],
  );

  // Reset approval when token changes
  useEffect(() => {
    setIsApproved(false);
    // Re-parse amount for new token if there's an amount entered
    if (depositAmount) {
      const parsed = parseCollateralAmount(depositAmount);
      setDepositAmountBigInt(parsed);
    }
  }, [selectedCollateralToken?.address]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update BigInt when amount changes
  useEffect(() => {
    if (depositAmount) {
      const parsed = parseCollateralAmount(depositAmount);
      setDepositAmountBigInt(parsed);
    } else {
      setDepositAmountBigInt(0n);
    }
  }, [depositAmount, parseCollateralAmount]);

  // Check if approved - also reset when token changes
  useEffect(() => {
    if (allowance !== undefined && depositAmountBigInt > 0n) {
      setIsApproved(allowance >= depositAmountBigInt);
    } else {
      setIsApproved(false);
    }
  }, [allowance, depositAmountBigInt, collateralAddress]); // Added collateralAddress to deps

  const handleMaxDeposit = useCallback(() => {
    // Use selected token balance if available, otherwise use the passed collateral balance
    const tokenBalance = selectedTokenBalance?.balance
      ? formatWithCommas(selectedTokenBalance.balance.toFixed(selectedCollateralToken?.displayPrecision || 6))
      : collateralBalance;
    // Remove commas from formatted balance and handle very large numbers
    const cleanBalance = tokenBalance.replace(/,/g, '');
    // Ensure the number is properly formatted without scientific notation
    const numericValue = parseFloat(cleanBalance);
    if (!isNaN(numericValue)) {
      // Use fixed notation to avoid scientific notation for large numbers
      const fixedValue = numericValue.toFixed(6).replace(/\.?0+$/, '');
      // Format with commas for display
      setDepositAmount(formatWithCommas(fixedValue));
    } else {
      setDepositAmount(formatWithCommas(cleanBalance));
    }
  }, [selectedTokenBalance?.balance, selectedCollateralToken?.displayPrecision, collateralBalance]);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      // Remove commas for validation
      const cleanValue = removeCommas(value);

      // Allow only numbers and a single decimal point
      if (cleanValue === '' || /^\d*\.?\d*$/.test(cleanValue)) {
        // Format with commas for display
        const formattedValue = cleanValue === '' ? '' : formatWithCommas(cleanValue);
        setDepositAmount(formattedValue);

        // Validate against balance
        if (cleanValue !== '') {
          const inputValue = parseFloat(cleanValue);
          const tokenBalance = selectedTokenBalance?.balance
            ? selectedTokenBalance.balance.toFixed(selectedCollateralToken?.displayPrecision || 6)
            : collateralBalance;
          const maxBalance = parseFloat(tokenBalance.replace(/,/g, ''));
          if (!isNaN(inputValue) && !isNaN(maxBalance) && inputValue > maxBalance) {
            const formattedBalance = formatWithCommas(tokenBalance);
            setDepositError(
              `Please enter an amount that is ${formattedBalance} ${selectedCollateralToken?.symbol || strategyInfo.collateralToken} or less.`,
            );
          } else {
            setDepositError('');
          }
        } else {
          setDepositError('');
        }
      }
    },
    [
      selectedTokenBalance?.balance,
      selectedCollateralToken?.displayPrecision,
      collateralBalance,
      selectedCollateralToken?.symbol,
      strategyInfo.collateralToken,
    ],
  );

  const handleDeposit = useCallback(async () => {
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

    if (!depositAmount || depositError) return;

    // Validate amount
    const cleanAmount = removeCommas(depositAmount);
    const depositValue = parseFloat(cleanAmount);
    if (isNaN(depositValue) || depositValue <= 0) {
      notify.error('Invalid Amount', 'Please enter a valid deposit amount');
      return;
    }

    // Check balance
    const tokenBalance = selectedTokenBalance?.balance
      ? selectedTokenBalance.balance.toFixed(selectedCollateralToken?.displayPrecision || 6)
      : collateralBalance;
    const maxBalance = parseFloat(tokenBalance.replace(/,/g, ''));
    if (depositValue > maxBalance) {
      const formattedBalance = formatWithCommas(tokenBalance);
      notify.error(
        'Insufficient Balance',
        `Deposit amount exceeds your balance of ${formattedBalance} ${selectedCollateralToken?.symbol || cauldronData?.data?.collateralTokenData?.symbol || ''}`,
      );
      return;
    }

    setIsProcessing(true);

    try {
      if (!isApproved) {
        // Need to approve first
        console.log('Approving token spend...');
        notify.transactionPending(
          'Approval',
          `Approving ${selectedCollateralToken?.symbol || cauldronData?.data?.collateralTokenData?.symbol || 'token'} spending...`,
        );
        await approveTx.sendTransaction();

        // After approval, invalidate queries to refresh approval status
        await new Promise((resolve) => setTimeout(resolve, 2000));

        notify.success(
          'Approved',
          `${selectedCollateralToken?.symbol || cauldronData?.data?.collateralTokenData?.symbol || 'Token'} spending approved`,
          'Approval',
        );

        // The useEffect will update isApproved automatically after queries refresh
        setIsProcessing(false);
      } else {
        // Proceed with deposit
        console.log('Depositing...');
        notify.transactionPending(
          'Deposit',
          `Depositing ${depositAmount} ${selectedCollateralToken?.symbol || cauldronData?.data?.collateralTokenData?.symbol || ''}...`,
        );
        await depositTx.sendTransaction();
        // The deposit transaction already handles query invalidation and reset
      }
    } catch (error: any) {
      console.error('Transaction failed:', error);
      notify.transactionError(
        isApproved ? 'Deposit' : 'Approval',
        error?.message || 'Transaction failed. Please try again.',
      );
      setIsProcessing(false);
    }
  }, [
    depositAmount,
    depositError,
    collateralBalance,
    selectedTokenBalance,
    selectedCollateralToken,
    isApproved,
    notify,
    cauldronData,
    approveTx,
    depositTx,
    lendingAccountAddress,
    createAccountTx,
  ]);

  return (
    <>
      {/* Deposit Amount Section */}
      <div className="flex flex-col gap-4 w-full">
        <span className="font-inter font-normal text-base text-white">Deposit Amount</span>

        {/* Collateral Input Card */}
        <div
          className={`flex flex-row items-center justify-between p-6 bg-white/5 rounded-2xl border ${
            depositError ? 'border-red-500/95' : 'border-white/10'
          }`}
        >
          <div className="flex flex-col gap-2 flex-1">
            <input
              type="text"
              value={depositAmount}
              onChange={handleAmountChange}
              placeholder="0.0"
              className="bg-transparent text-white text-3xl font-medium font-inter placeholder-white/30 focus:outline-none w-full"
            />
            <span className="font-inter font-normal text-sm text-white/40">
              {(() => {
                if (!depositAmount) return '$0';
                const cleanAmount = removeCommas(depositAmount);
                const amount = parseFloat(cleanAmount);
                if (isNaN(amount) || amount === 0) return '$0';

                // Get price directly using the selected token symbol
                const price = prices.get(selectedCollateralToken?.symbol || strategyInfo.collateralToken);
                if (!price) return '$0';

                const usdValue = BigNumber(amount).multipliedBy(price);
                return `$${usdValue.toFormat(2)}`;
              })()}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <TokenSelector
              tokens={
                availableCollateralTokens ||
                (cauldronData?.data?.collateralTokenData ? [cauldronData.data.collateralTokenData] : [])
              }
              selectedToken={selectedCollateralToken}
              onTokenSelect={setSelectedCollateralToken}
              className=""
            />
            <button
              className="font-inter font-normal text-sm text-white/60 hover:text-white/80 transition-colors cursor-pointer text-right"
              onClick={handleMaxDeposit}
            >
              {selectedTokenBalance?.balance
                ? formatWithCommas(selectedTokenBalance.balance.toFixed(selectedCollateralToken?.displayPrecision || 6))
                : collateralBalance}{' '}
              {selectedCollateralToken?.symbol || strategyInfo.collateralToken}
            </button>
          </div>
        </div>
        {depositError && <span className="font-inter font-normal text-base text-red-500/95">{depositError}</span>}
      </div>

      {/* To Receive Section */}
      <div className="flex flex-col gap-4 w-full mt-4">
        <span className="font-inter font-normal text-base text-white">To Receive</span>

        <div className="flex flex-col gap-3">
          <div className="flex flex-row justify-between items-center w-full">
            <span className="font-inter font-normal text-base text-white/60">
              {cauldronData?.data?.collateralTokenData?.symbol || strategyInfo.collateralToken} Shares
            </span>
            <span className="font-inter font-normal text-base text-white">
              {sharesToReceive && depositAmountBigInt > 0n
                ? `${formatUnits(sharesToReceive, cauldronData?.data?.collateralTokenData?.decimals || 18)} ${cauldronData?.data?.collateralTokenData?.symbol || strategyInfo.collateralToken}`
                : `0 ${cauldronData?.data?.collateralTokenData?.symbol || strategyInfo.collateralToken}`}
            </span>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <button
        className={`flex flex-row justify-center items-center px-5 py-3 gap-2.5 w-full h-14 rounded-xl border-none cursor-pointer font-inter font-medium text-lg leading-[150%] transition-all duration-300 mt-6 ${
          !isConnected ||
          isProcessing ||
          depositError ||
          (!lendingAccountAddress || lendingAccountAddress === zeroAddress ? false : !depositAmount)
            ? 'bg-white/15 text-white/40 cursor-not-allowed opacity-50'
            : 'bg-white text-black hover:bg-white/90'
        }`}
        onClick={handleDeposit}
        disabled={!isConnected || isProcessing || !!depositError}
      >
        {isProcessing
          ? 'Processing...'
          : !isConnected
            ? 'Connect Wallet'
            : !lendingAccountAddress || lendingAccountAddress === zeroAddress
              ? 'Create Lending Account'
              : !depositAmount
                ? 'Enter Amount'
                : !isApproved
                  ? 'Approve'
                  : 'Deposit'}
      </button>
    </>
  );
};

export default DepositTab;
