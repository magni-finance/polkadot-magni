import TokenSelector from '@/components/TokenSelector';
import { AdapterConfig, ERC20Config } from '@/contracts';
import {
  TokenBalanceReturnType,
  useApproveSendTransaction,
  useCreateAccountSendTransaction,
  useDepositSendTransaction,
  useTokenBalance,
  useUniswapV3FlashSwapSendTransaction,
} from '@/hooks';
import { CalidronDataReturnType } from '@/hooks/cauldron';
import { useBestUniswapPool, useQuoteExactInputSingle } from '@/hooks/uniswap';
import { calculateCollateralRatio } from '@/lib/calc';
import { formatWithCommas, fromBigInt, removeCommas, toBigInt } from '@/lib/convert';
import { TokenMetadataType } from '@/network/types';
import { useNotifications } from '@/services/notification';

import { formatUnits, parseUnits, zeroAddress } from 'viem';
import { useAccount, useReadContract } from 'wagmi';

import BigNumber from 'bignumber.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { StrategyInfo, UserPosition } from '../types';

const MIN_LEVERAGE = 1;
const MAX_LEVERAGE = 10;

interface LeverageTabProps {
  isLeverageEnabled: boolean;
  isConnected: boolean;
  collateralBalance: string;
  lendingAccountAddress?: string;
  adapterAddress: string;
  cauldronAddress: string;
  collateralTokenBalance: TokenBalanceReturnType;
  mBTCBalance: TokenBalanceReturnType;
  bestUniswapPool: ReturnType<typeof useBestUniswapPool>['pool'];
  strategyInfo: StrategyInfo;
  userPosition?: UserPosition;
  cauldronData?: CalidronDataReturnType;
  prices: Map<string, number>;
  availableCollateralTokens?: TokenMetadataType[]; // Available collateral tokens for this cauldron
  selectedCollateralToken: TokenMetadataType | null;
  setSelectedCollateralToken: (token: TokenMetadataType | null) => void;
}

const LeverageTab: React.FC<LeverageTabProps> = ({
  isLeverageEnabled,
  isConnected,
  collateralBalance,
  lendingAccountAddress,
  adapterAddress,
  cauldronAddress,
  collateralTokenBalance,
  mBTCBalance,
  bestUniswapPool,
  strategyInfo,
  userPosition,
  cauldronData,
  prices,
  availableCollateralTokens,
  selectedCollateralToken,
  setSelectedCollateralToken,
}) => {
  const { notify } = useNotifications();

  const [depositAmount, setDepositAmount] = useState('');
  const [depositAmountBI, setDepositAmountBI] = useState(0n);
  const [leverage, setLeverage] = useState(MIN_LEVERAGE);
  const [leverageError, setLeverageError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const createAccountTx = useCreateAccountSendTransaction();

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
  const selectedTokenAddress = useMemo(() => {
    return selectedCollateralToken?.address || zeroAddress;
  }, [selectedCollateralToken, cauldronData]);

  // Check approval status
  const { data: allowance, queryKey: allowanceQueryKey } = useReadContract({
    ...ERC20Config(selectedTokenAddress),
    functionName: 'allowance',
    args: [useAccount().address || zeroAddress, (lendingAccountAddress as `0x${string}`) || zeroAddress],
  });
  // Setup approval transaction
  const approveTx = useApproveSendTransaction(
    selectedTokenAddress,
    (lendingAccountAddress as `0x${string}`) || zeroAddress,
    depositAmountBI,
  );
  // Reset approval when token changes
  useEffect(() => {
    setIsApproved(false);
    // Re-parse amount for new token if there's an amount entered
    if (depositAmount) {
      const parsed = parseCollateralAmount(depositAmount);
      setDepositAmountBI(parsed);
    }
  }, [selectedCollateralToken?.address]); // eslint-disable-line react-hooks/exhaustive-deps

  // Check if we need to convert deposit amount to shares (when selected token differs from cauldron collateral)
  const needsConversion = useMemo(() => {
    return (
      selectedCollateralToken?.address !== undefined &&
      cauldronData?.data?.collateralTokenData?.address !== undefined &&
      selectedCollateralToken?.address !== cauldronData?.data?.collateralTokenData?.address
    );
  }, [selectedCollateralToken?.address, cauldronData?.data?.collateralTokenData?.address]);

  // Calculate shares using convertToShares when selected token differs from cauldron collateral
  const { data: depositAmountInShareBI } = useReadContract({
    ...AdapterConfig(adapterAddress),
    functionName: 'convertToShares',
    args: [selectedTokenAddress, depositAmountBI],
    query: {
      // Only query when we have a valid deposit amount and need conversion
      enabled: depositAmountBI > 0n && !!adapterAddress && adapterAddress !== zeroAddress && needsConversion,
    },
  });

  const effectiveDepositAmountBI = useMemo(() => {
    if (needsConversion && depositAmountInShareBI) return depositAmountInShareBI;
    return depositAmountBI;
  }, [needsConversion, depositAmountInShareBI, depositAmountBI]);

  // Update BigInt when amount changes
  useEffect(() => {
    if (depositAmount) {
      const parsed = parseCollateralAmount(depositAmount);
      setDepositAmountBI(parsed);
    } else {
      setDepositAmountBI(0n);
    }
  }, [depositAmount, parseCollateralAmount]);

  // Check if leverage deposit is approved - also reset when token changes
  useEffect(() => {
    if (allowance !== undefined && depositAmountBI > 0n) {
      setIsApproved(allowance >= depositAmountBI);
    } else {
      setIsApproved(false);
    }
  }, [allowance, depositAmountBI, selectedTokenAddress]); // Added collateralAddress to deps

  // naively calculated leveraged collateral to be deposited (from user input + flash swap)
  const naiveTotalCollateralBI = useMemo(() => {
    if (!effectiveDepositAmountBI || !leverage) return 0n;
    return (effectiveDepositAmountBI * BigInt(Math.floor((leverage - 1) * 100))) / 100n;
  }, [effectiveDepositAmountBI, leverage]);

  const debtTokenToBorrowBI = useMemo(() => {
    if (
      !effectiveDepositAmountBI ||
      leverage <= 1 ||
      !cauldronData?.data?.exchangeRate ||
      !cauldronData.data.collateralDecimals ||
      !cauldronData.data.mTokenDecimals
    )
      return 0n;

    const exchangeRate = toBigInt(cauldronData.data.exchangeRate, cauldronData.data.exchangeRateDecimals);

    return (
      (naiveTotalCollateralBI *
        parseUnits('1', cauldronData.data.exchangeRateDecimals + cauldronData.data.mTokenDecimals)) /
      (exchangeRate * parseUnits('1', cauldronData.data.collateralDecimals))
    );
  }, [
    effectiveDepositAmountBI,
    leverage,
    cauldronData?.data.exchangeRate,
    cauldronData?.data.collateralDecimals,
    cauldronData?.data.mTokenDecimals,
    cauldronData?.data.exchangeRateDecimals,
    naiveTotalCollateralBI,
  ]);

  // Calculate leveraged borrow amount for display
  const debtTokenToBorrowStr = useMemo(() => {
    if (!cauldronData?.data.mTokenDecimals) return '0';
    return formatUnits(debtTokenToBorrowBI, cauldronData.data.mTokenDecimals);
  }, [cauldronData?.data.mTokenDecimals, debtTokenToBorrowBI]);

  const collateralQuote = useQuoteExactInputSingle(
    debtTokenToBorrowBI > 0n
      ? {
          tokenIn: cauldronData?.data?.mTokenData?.address || zeroAddress,
          tokenOut: selectedCollateralToken?.address || zeroAddress,
          amountIn: debtTokenToBorrowBI,
          fee: 3000,
        }
      : undefined,
  );

  const expectedCollateralFromPoolBI = useMemo(() => {
    if (!effectiveDepositAmountBI || !leverage || !naiveTotalCollateralBI) return 0n;
    return naiveTotalCollateralBI - effectiveDepositAmountBI;
  }, [effectiveDepositAmountBI, leverage, naiveTotalCollateralBI]);

  const actualCollateralFromPoolBI = useMemo(() => {
    if (!collateralQuote?.data?.amountOut) return 0n;
    return collateralQuote.data?.amountOut;
  }, [collateralQuote?.data?.amountOut]);

  // Calculate shares for the collateral from pool when using a different token
  const { data: actualCollateralFromPoolInShareBI } = useReadContract({
    ...AdapterConfig(adapterAddress),
    functionName: 'convertToShares',
    args: [selectedTokenAddress, actualCollateralFromPoolBI],
    query: {
      // Only query when we have a valid amount and need conversion
      enabled: actualCollateralFromPoolBI > 0n && !!adapterAddress && adapterAddress !== zeroAddress && needsConversion,
    },
  });

  // Use converted shares or original amount based on token match
  const effectiveCollateralFromPoolBI = useMemo(() => {
    if (needsConversion && actualCollateralFromPoolInShareBI) {
      return actualCollateralFromPoolInShareBI;
    }
    return actualCollateralFromPoolBI;
  }, [needsConversion, actualCollateralFromPoolInShareBI, actualCollateralFromPoolBI]);

  const priceImpact = useMemo(() => {
    // Only calculate price impact if we have an actual quote to compare with expected
    if (
      !expectedCollateralFromPoolBI ||
      !actualCollateralFromPoolBI ||
      actualCollateralFromPoolBI === 0n ||
      !cauldronData?.data.collateralDecimals ||
      !cauldronData?.data.mTokenDecimals ||
      !cauldronData?.data.exchangeRate
    ) {
      return new BigNumber(0);
    }

    const actualCollateralFromPoolBigNumber = fromBigInt(
      actualCollateralFromPoolBI,
      cauldronData?.data.collateralDecimals,
    );
    const quoteInDebt = actualCollateralFromPoolBigNumber.dividedBy(cauldronData?.data.exchangeRate);
    const totalDebtBigNumber = fromBigInt(debtTokenToBorrowBI, cauldronData?.data.mTokenDecimals);
    const diff = quoteInDebt.minus(totalDebtBigNumber);

    return diff.multipliedBy(100).dividedBy(totalDebtBigNumber);
  }, [
    actualCollateralFromPoolBI,
    cauldronData?.data.collateralDecimals,
    cauldronData?.data.exchangeRate,
    cauldronData?.data.mTokenDecimals,
    expectedCollateralFromPoolBI,
    debtTokenToBorrowBI,
  ]);
  const priceImpactStr = useMemo(() => {
    // Show "Calculating..." if we don't have a quote yet but expect one
    if (expectedCollateralFromPoolBI > 0n && actualCollateralFromPoolBI === 0n) {
      return 'Calculating...';
    }
    return priceImpact.toFixed(2) + '%';
  }, [priceImpact, expectedCollateralFromPoolBI, actualCollateralFromPoolBI]);

  const totalCollateralBI = useMemo(() => {
    return effectiveDepositAmountBI + effectiveCollateralFromPoolBI;
  }, [effectiveDepositAmountBI, effectiveCollateralFromPoolBI]);

  const afterCollateralRatio = useMemo(() => {
    if (
      !cauldronData?.data.adapter__userSharesInAsset ||
      !cauldronData?.data.collateralDecimals ||
      !cauldronData?.data.exchangeRate ||
      !cauldronData?.data.mTokenDecimals ||
      !cauldronData?.data.totalBorrow ||
      !cauldronData?.data.userBorrowPart ||
      !cauldronData?.data.BORROW_OPENING_FEE
    ) {
      return new BigNumber(0);
    }

    const totalCollateral = fromBigInt(totalCollateralBI, cauldronData.data.collateralDecimals);
    const debtTokenToBorrow = fromBigInt(debtTokenToBorrowBI, cauldronData.data.mTokenDecimals);
    const debtTokenToBorrowAfterFee = debtTokenToBorrow.multipliedBy(cauldronData.data.BORROW_OPENING_FEE.plus(1));

    return calculateCollateralRatio(
      cauldronData.data.adapter__userSharesInAsset.plus(totalCollateral),
      cauldronData.data.totalBorrow.toElastic(cauldronData.data.userBorrowPart, true).plus(debtTokenToBorrowAfterFee),
      cauldronData?.data.exchangeRate,
    );
  }, [
    cauldronData?.data.adapter__userSharesInAsset,
    cauldronData?.data.collateralDecimals,
    cauldronData?.data.exchangeRate,
    cauldronData?.data.mTokenDecimals,
    cauldronData?.data.totalBorrow,
    cauldronData?.data.userBorrowPart,
    cauldronData?.data.BORROW_OPENING_FEE,
    totalCollateralBI,
    debtTokenToBorrowBI,
  ]);

  const afterCollateralRatioStr = useMemo(() => {
    return afterCollateralRatio.toFixed(2) + '%';
  }, [afterCollateralRatio]);

  const exceedsMaxLTV = useMemo(() => {
    if (!cauldronData?.data.COLLATERIZATION_RATE) return false;
    return afterCollateralRatio.gte(cauldronData.data.COLLATERIZATION_RATE?.multipliedBy(100));
  }, [afterCollateralRatio, cauldronData?.data.COLLATERIZATION_RATE]);

  // Check if exceeds max LTV and set error
  useEffect(() => {
    if (exceedsMaxLTV && depositAmount && leverage > 1) {
      const maxLTV = cauldronData?.data.COLLATERIZATION_RATE?.multipliedBy(100).toFixed(2);
      setLeverageError(
        `This position would exceed the maximum collaterization ratio of ${maxLTV}%. Please reduce your deposit amount or leverage.`,
      );
    } else if (!exceedsMaxLTV && leverageError && leverageError.includes('collaterization ratio')) {
      // Clear collaterization ratio error if it's no longer exceeding
      setLeverageError('');
    }
  }, [exceedsMaxLTV, depositAmount, leverage, cauldronData?.data.COLLATERIZATION_RATE, leverageError]);

  // Flash swap setup
  const debTokenIsToken1 = useMemo(() => {
    return (
      selectedCollateralToken &&
      cauldronData?.data.mTokenData &&
      selectedCollateralToken.address.toLowerCase() < cauldronData.data.mTokenData.address.toLowerCase()
    );
  }, [cauldronData, selectedCollateralToken]);

  const zeroForOne = debTokenIsToken1 ? false : true;

  const sqrtPriceLimitX96 = useMemo(() => {
    return zeroForOne ? 4295128739n + 1n : 1461446703485210103287273052203988822378723970342n - 1n;
  }, [zeroForOne]);

  // Setup transactions
  const depositTx = useDepositSendTransaction(
    adapterAddress as `0x${string}`,
    selectedTokenAddress as `0x${string}`,
    depositAmountBI,
    [allowanceQueryKey, collateralTokenBalance.queryKey, ...(cauldronData?.queryKeys ?? [])],
    () => {
      // Success handled after all operations
    },
  );

  const uniswapV3FlashSwapTx = useUniswapV3FlashSwapSendTransaction(
    (bestUniswapPool?.poolAddress as `0x${string}`) || zeroAddress,
    zeroForOne,
    -(collateralQuote.data?.amountOut ?? 0n),
    sqrtPriceLimitX96,
    (cauldronAddress as `0x${string}`) || zeroAddress,
    selectedTokenAddress as `0x${string}`,
    debtTokenToBorrowBI,
    (cauldronData?.data?.adapter as `0x${string}`) || zeroAddress,
    depositAmountBI,
    [...(cauldronData?.queryKeys ?? []), collateralTokenBalance.queryKey, mBTCBalance.queryKey],
    () => {
      // Clear form after successful leverage
      setDepositAmount('');
      setLeverageError('');
      setLeverage(MIN_LEVERAGE);
      setDepositAmountBI(0n);
      setIsProcessing(false);
      notify.success(
        'Leverage Applied',
        `Successfully applied ${leverage.toFixed(1)}x leverage to your position`,
        'Leverage',
      );
    },
  );

  const handleLeveragedDeposit = useCallback(async () => {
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

    if (!depositAmount || leverageError) return;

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
        `Deposit amount exceeds your balance of ${formattedBalance} ${selectedCollateralToken?.symbol || ''}`,
      );
      return;
    }

    setIsProcessing(true);

    try {
      // Check approval
      if (!isApproved) {
        // Need to approve first
        console.log('Approving token spend...');
        notify.transactionPending('Approval', `Approving ${selectedCollateralToken?.symbol || 'token'} spending...`);
        await approveTx.sendTransaction();

        // After approval, invalidate queries to refresh approval status
        await new Promise((resolve) => setTimeout(resolve, 2000));

        notify.success('Approved', `${selectedCollateralToken?.symbol || 'Token'} spending approved`, 'Approval');

        // The useEffect will update isLeverageApproved automatically after queries refresh
        setIsProcessing(false);
      } else {
        // For leverage = 1, just do a normal deposit
        if (leverage === 1) {
          console.log('Depositing without leverage...');
          notify.transactionPending(
            'Deposit',
            `Depositing ${depositAmount} ${selectedCollateralToken?.symbol || ''}...`,
          );
          await depositTx.sendTransaction();

          // Clear form after successful deposit
          setDepositAmount('');
          setLeverageError('');
          setLeverage(MIN_LEVERAGE);
          setIsProcessing(false);
          notify.deposit('deposit', selectedCollateralToken?.symbol || '', 'Successfully deposited to strategy');
        } else {
          // Use flash swap for leverage > 1
          console.log(`Applying ${leverage}x leverage...`);
          notify.transactionPending(
            'Flash Swap',
            `Executing ${leverage.toFixed(1)}x leveraged position via flash swap...`,
          );

          try {
            await uniswapV3FlashSwapTx.sendTransaction();
            // Success handled in transaction callback
          } catch (error: any) {
            console.error('Flash swap failed:', error);
            notify.transactionError('Flash Swap', error?.message || 'Flash swap transaction failed');
            setIsProcessing(false);
          }
        }
      }
    } catch (error: any) {
      console.error('Transaction failed:', error);
      notify.transactionError(
        isApproved ? 'Leverage' : 'Approval',
        error?.message || 'Transaction failed. Please try again.',
      );
      setIsProcessing(false);
    }
  }, [
    depositAmount,
    leverageError,
    leverage,
    collateralBalance,
    isApproved,
    notify,
    cauldronData,
    approveTx,
    depositTx,
    uniswapV3FlashSwapTx,
    lendingAccountAddress,
    createAccountTx,
  ]);

  const handleMaxLeverage = useCallback(() => {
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

  // ===== UI Display Calculations =====
  // USD value calculation for deposit amount
  const depositAmountUsdStr = useMemo(() => {
    if (!depositAmount) return '$0';
    const cleanAmount = removeCommas(depositAmount);
    const amount = parseFloat(cleanAmount);
    if (isNaN(amount) || amount === 0) return '$0';

    const price = prices.get(selectedCollateralToken?.symbol || strategyInfo.collateralToken);
    if (!price) return '$0';

    const usdValue = BigNumber(amount).multipliedBy(price);
    return `$${usdValue.toFormat(2)}`;
  }, [depositAmount, prices, strategyInfo.collateralToken]);

  // Leverage slider percentage for gradient
  const leverageSliderPercentage = useMemo(() => {
    return ((leverage - MIN_LEVERAGE) / (MAX_LEVERAGE - MIN_LEVERAGE)) * 100;
  }, [leverage]);

  // Leverage slider gradient style
  const leverageSliderGradient = useMemo(() => {
    return `linear-gradient(to right, #4ade80 0%, #4ade80 ${leverageSliderPercentage}%, rgba(255, 255, 255, 0.1) ${leverageSliderPercentage}%, rgba(255, 255, 255, 0.1) 100%)`;
  }, [leverageSliderPercentage]);

  // Leverage scale marks for slider
  const leverageScaleMarks = useMemo(() => {
    return [...Array(5)].map((_, i) => {
      const value = MIN_LEVERAGE + (i * (MAX_LEVERAGE - MIN_LEVERAGE)) / 4;
      return value.toFixed(1);
    });
  }, []);

  // Total leveraged position display - use actual values that will be deposited
  const totalLeveragedPositionStr = useMemo(() => {
    if (!totalCollateralBI || !cauldronData?.data.collateralDecimals) {
      return `0 ${selectedCollateralToken?.symbol || ''}`;
    }
    // Use the actual values that account for conversions and slippage
    const actualTotal = fromBigInt(totalCollateralBI, cauldronData.data.collateralDecimals);
    return `${actualTotal.toFixed(6)} ${cauldronData.data.collateralTokenData?.symbol || ''}`;
  }, [
    totalCollateralBI,
    cauldronData?.data.collateralDecimals,
    cauldronData?.data.collateralTokenData,
    selectedCollateralToken?.symbol,
  ]);

  // User deposit display with symbol
  const depositAmountStr = useMemo(() => {
    if (!depositAmount) return `0 ${selectedCollateralToken?.symbol || ''}`;
    return `${parseFloat(removeCommas(depositAmount)).toFixed(6)} ${selectedCollateralToken?.symbol || ''}`;
  }, [depositAmount, selectedCollateralToken?.symbol]);

  const depositAmountInShareStr = useMemo(() => {
    if (!depositAmount || !needsConversion || !depositAmountInShareBI || !cauldronData?.data.collateralDecimals) {
      return `0 ${cauldronData?.data.collateralTokenData?.symbol || ''}`;
    }
    const sharesDisplay = formatUnits(depositAmountInShareBI, cauldronData.data.collateralDecimals);
    return `${parseFloat(sharesDisplay).toFixed(6)} ${cauldronData.data.collateralTokenData?.symbol || ''}`;
  }, [
    depositAmount,
    needsConversion,
    depositAmountInShareBI,
    cauldronData?.data.collateralDecimals,
    cauldronData?.data.collateralTokenData?.symbol,
  ]);

  // Collateral from pool display - use expected value if actual quote is not available
  const collateralFromPoolStr = useMemo(() => {
    // Use actual quote if available, otherwise use expected value
    const collateralFromPool =
      actualCollateralFromPoolBI > 0n ? actualCollateralFromPoolBI : expectedCollateralFromPoolBI;
    const bi = fromBigInt(collateralFromPool, selectedCollateralToken?.decimals || 18);
    return `${bi.toFixed(6)} ${selectedCollateralToken?.symbol}`;
  }, [
    actualCollateralFromPoolBI,
    expectedCollateralFromPoolBI,
    selectedCollateralToken?.decimals,
    selectedCollateralToken?.symbol,
    cauldronData?.data?.collateralDecimals,
  ]);

  // Formatted deposit amount for summary
  const formattedDepositAmountStr = useMemo(() => {
    return depositAmount
      ? `${parseFloat(removeCommas(depositAmount)).toFixed(6)} ${selectedCollateralToken?.symbol}`
      : `0 ${selectedCollateralToken?.symbol}`;
  }, [depositAmount, selectedCollateralToken?.symbol]);

  return (
    <>
      {/* Show message if no liquidity pools are available */}
      {!isLeverageEnabled && (
        <div className="flex flex-col items-center justify-center py-12 px-6 gap-4 mb-4 w-full">
          <div className="text-white/60 text-lg text-center">Leverage is not available for this strategy</div>
          <div className="text-white/40 text-sm text-center max-w-md">
            No Uniswap V3 liquidity pools found between {strategyInfo.collateralToken} and {strategyInfo.debtToken}.
            Leverage functionality requires sufficient liquidity in Uniswap V3 pools.
          </div>
        </div>
      )}
      <>
        {/* Deposit Amount Section */}
        <div className="flex flex-col gap-4 w-full">
          <span className="font-inter font-normal text-base text-white">Deposit Amount</span>

          {/* Collateral Input Card */}
          <div
            className={`flex flex-row items-center justify-between p-6 bg-white/5 rounded-2xl border ${
              leverageError ? 'border-red-500/95' : 'border-white/10'
            }`}
          >
            <div className="flex flex-col gap-2 flex-1">
              <input
                type="text"
                value={depositAmount}
                disabled={!isLeverageEnabled}
                onChange={(e) => {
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
                        setLeverageError(
                          `Please enter an amount that is ${formattedBalance} ${selectedCollateralToken?.symbol || strategyInfo.collateralToken} or less.`,
                        );
                      } else {
                        // Clear balance error but don't clear if there's a collaterization ratio error
                        if (!leverageError || !leverageError.includes('collaterization ratio')) {
                          setLeverageError('');
                        }
                      }
                    } else {
                      // Clear error only if it's not a collaterization ratio error
                      if (!leverageError || !leverageError.includes('collaterization ratio')) {
                        setLeverageError('');
                      }
                    }
                  }
                }}
                placeholder="0.0"
                className={`bg-transparent text-white text-3xl font-medium font-inter placeholder-white/30 focus:outline-none w-full ${!isLeverageEnabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
              <span className="font-inter font-normal text-sm text-white/40">{depositAmountUsdStr}</span>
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
                className={`font-inter font-normal text-sm transition-colors text-right ${!isLeverageEnabled ? 'text-white/30 cursor-not-allowed' : 'text-white/60 hover:text-white/80 cursor-pointer'}`}
                onClick={handleMaxLeverage}
                disabled={!isLeverageEnabled}
              >
                {selectedTokenBalance?.balance
                  ? formatWithCommas(
                      selectedTokenBalance.balance.toFixed(selectedCollateralToken?.displayPrecision || 6),
                    )
                  : collateralBalance}{' '}
                {selectedCollateralToken?.symbol || strategyInfo.collateralToken}
              </button>
            </div>
          </div>
          {leverageError && <span className="font-inter font-normal text-base text-red-500/95">{leverageError}</span>}
        </div>

        {/* Leverage Slider Section */}
        <div className="flex flex-col gap-4 w-full mt-4">
          <div className="flex flex-row justify-between items-center">
            <span className="font-inter font-normal text-base text-white">Leverage</span>
            <div className="flex flex-row items-center gap-2">
              <input
                type="number"
                min={MIN_LEVERAGE.toString()}
                max={MAX_LEVERAGE.toString()}
                step="0.1"
                value={leverage}
                disabled={!isLeverageEnabled}
                onChange={(e) => {
                  const inputValue = e.target.value;
                  // Allow empty input or valid numbers
                  if (inputValue === '') {
                    return;
                  }
                  const value = parseFloat(inputValue);
                  if (!isNaN(value)) {
                    // Allow typing even if temporarily outside range
                    setLeverage(value);
                  }
                }}
                onBlur={(e) => {
                  const value = parseFloat(e.target.value);
                  if (isNaN(value) || value < MIN_LEVERAGE) {
                    setLeverage(MIN_LEVERAGE);
                  } else if (value > MAX_LEVERAGE) {
                    setLeverage(MAX_LEVERAGE);
                  } else {
                    // Round to 1 decimal place on blur
                    setLeverage(Math.round(value * 10) / 10);
                  }
                }}
                className={`w-16 px-2 py-1 bg-white/10 border border-white/20 rounded-lg text-white text-center font-medium transition-colors ${!isLeverageEnabled ? 'opacity-50 cursor-not-allowed' : 'focus:outline-none focus:border-white/40'}`}
              />
              <span className="font-inter font-medium text-base text-white">x</span>
            </div>
          </div>

          <div className="relative w-full">
            <style>
              {`
              .leverage-slider::-webkit-slider-thumb {
                appearance: none;
                width: 20px;
                height: 20px;
                background: white;
                border-radius: 50%;
                cursor: pointer;
              }
              .leverage-slider::-moz-range-thumb {
                width: 20px;
                height: 20px;
                background: white;
                border-radius: 50%;
                cursor: pointer;
                border: none;
              }
            `}
            </style>
            <input
              type="range"
              min={MIN_LEVERAGE.toString()}
              max={MAX_LEVERAGE.toString()}
              step="0.1"
              value={leverage}
              disabled={!isLeverageEnabled}
              onChange={(e) => setLeverage(parseFloat(e.target.value))}
              className={`w-full h-2 bg-white/10 rounded-lg appearance-none leverage-slider ${!isLeverageEnabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              style={{
                background: leverageSliderGradient,
              }}
            />
          </div>

          <div className="flex flex-row justify-between items-center text-xs text-white/40">
            {leverageScaleMarks.map((mark, i) => (
              <span key={i}>{mark}x</span>
            ))}
          </div>

          {leverage > MIN_LEVERAGE && (
            <>
              {/* Flash Swap Information Box */}
              <div className="flex flex-col gap-2 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <div className="flex flex-row items-start gap-2">
                  <svg
                    className="w-5 h-5 mt-0.5 text-blue-400 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div className="flex flex-col gap-1 flex-1">
                    <span className="font-inter font-medium text-sm text-blue-400">Uniswap V3 Flash Swap</span>
                    <span className="font-inter font-normal text-xs text-white/60">
                      This uses Uniswap V3 flash swaps to amplify your position. Flash swaps allow borrowing tokens
                      without upfront collateral, but the transaction will execute at current market prices.
                    </span>
                    <span className="font-inter font-normal text-xs text-white/60 mt-1">
                      <strong className="text-yellow-400">⚠️ Important:</strong> Price impact and slippage can occur
                      during the swap, especially for large positions or in low liquidity conditions. The final amounts
                      may differ from the displayed estimates.
                    </span>
                  </div>
                </div>
              </div>

              {/* Leverage Data Section */}
              <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-lg">
                <div className="flex flex-row items-center gap-2 mb-2">
                  <span className="font-inter font-medium text-sm text-white">Leverage Position Data</span>
                </div>

                {/* 1. User Deposit Amount */}
                <div className="flex flex-row justify-between items-center">
                  <span className="font-inter font-normal text-sm text-white/60">Collateral to Deposit</span>
                  <span className="font-inter font-normal text-sm text-white">{depositAmountStr}</span>
                </div>

                {needsConversion && depositAmountInShareBI && cauldronData?.data.collateralDecimals ? (
                  <div className="flex flex-row justify-between items-center">
                    <span className="font-inter font-normal text-sm text-white/60">
                      Collateral to Deposit (Converted)
                    </span>
                    <span className="font-inter font-normal text-sm text-white">{depositAmountInShareStr}</span>
                  </div>
                ) : null}

                {/* 2. Collateral from Pool */}
                <div className="flex flex-row justify-between items-center">
                  <span className="font-inter font-normal text-sm text-white/60">
                    Collateral from Pool (Flash Swap)
                  </span>
                  <span className="font-inter font-normal text-sm text-white">{collateralFromPoolStr}</span>
                </div>

                {/* 3. Debt Token to be Minted */}
                <div className="flex flex-row justify-between items-center">
                  <span className="font-inter font-normal text-sm text-white/60">Price Impact</span>
                  <span className="font-inter font-normal text-sm text-white">{priceImpactStr}</span>
                </div>

                {/* 3. Debt Token to be Minted */}
                <div className="flex flex-row justify-between items-center">
                  <span className="font-inter font-normal text-sm text-white/60">
                    {cauldronData?.data.mTokenData?.symbol || 'mBTC'} to Borrow
                  </span>
                  <span className="font-inter font-normal text-sm text-white">
                    {(() => {
                      // Show the debt amount with borrow opening fee if available
                      if (cauldronData?.data?.BORROW_OPENING_FEE && debtTokenToBorrowBI > 0n) {
                        const debtWithFee = fromBigInt(debtTokenToBorrowBI, cauldronData?.data?.mTokenDecimals || 8);
                        const totalWithFee = debtWithFee.multipliedBy(cauldronData.data.BORROW_OPENING_FEE.plus(1));
                        return `${totalWithFee.toFixed(8)} ${cauldronData.data.mTokenData?.symbol || 'mBTC'}`;
                      }
                      return `${debtTokenToBorrowStr} ${cauldronData?.data.mTokenData?.symbol || 'mBTC'}`;
                    })()}
                  </span>
                </div>

                {/* 4. Current Collateral Ratio */}
                <div className="flex flex-row justify-between items-center border-t border-white/10 pt-2">
                  <span className="font-inter font-normal text-sm text-white/60">Current Collateral Ratio</span>
                  <span className="font-inter font-normal text-sm text-white">
                    {userPosition?.collateralRatio || '0%'}
                  </span>
                </div>

                {/* 5. After Collateral Ratio After Transaction */}
                <div className="flex flex-row justify-between items-center">
                  <span className="font-inter font-normal text-sm text-white/60">After Collateral Ratio</span>
                  <span
                    className={`font-inter font-normal text-sm ${exceedsMaxLTV ? 'text-red-400' : 'text-green-400'}`}
                  >
                    {afterCollateralRatioStr || '0%'}
                    {exceedsMaxLTV && <span className="ml-1 text-xs">⚠️ Too High</span>}
                  </span>
                </div>

                {/* Total Position Summary */}
                <div className="flex flex-row justify-between items-center border-t border-white/10 pt-2 mt-1">
                  <span className="font-inter font-medium text-sm text-white">Total Leveraged Position</span>
                  <span className="font-inter font-medium text-sm text-white">{totalLeveragedPositionStr}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Summary Section */}
        <div className="flex flex-col gap-4 w-full mt-4">
          <span className="font-inter font-normal text-base text-white">Position Summary</span>

          <div className="flex flex-col gap-3">
            {/* Current Deposited Collateral */}
            <div className="flex flex-row justify-between items-center w-full">
              <span className="font-inter font-normal text-base text-white/60">Current Deposits</span>
              <span className="font-inter font-normal text-base text-white">
                {userPosition?.collateralDeposited || `0 ${cauldronData?.data?.collateralTokenData?.symbol || ''}`}
              </span>
            </div>

            {/* After Deposited Collateral */}
            <div className="flex flex-row justify-between items-center w-full">
              <span className="font-inter font-normal text-base text-white/60">Deposits After Flash Swap</span>
              <span className="font-inter font-normal text-base text-white">
                {(() => {
                  if (!cauldronData?.data?.adapter__userSharesInAsset || !cauldronData?.data?.collateralDecimals) {
                    return formattedDepositAmountStr;
                  }
                  const currentCollateral = cauldronData.data.adapter__userSharesInAsset;
                  // Use the actual total collateral that includes slippage
                  const depositCollateral = fromBigInt(totalCollateralBI, cauldronData.data.collateralDecimals);
                  const totalAfterCollateral = currentCollateral.plus(depositCollateral);
                  return `${totalAfterCollateral.toFixed(6)} ${cauldronData?.data?.collateralTokenData?.symbol || ''}`;
                })()}
              </span>
            </div>

            {/* Current Borrowed Debt Token */}
            <div className="flex flex-row justify-between items-center w-full">
              <span className="font-inter font-normal text-base text-white/60">Current Debt</span>
              <span className="font-inter font-normal text-base text-white">
                {userPosition?.debtBorrowed || `0 ${cauldronData?.data.mTokenData?.symbol || 'mBTC'}`}
              </span>
            </div>

            {/* After Borrowed Debt Token */}
            <div className="flex flex-row justify-between items-center w-full">
              <span className="font-inter font-normal text-base text-white/60">Debt After Flash Swap</span>
              <span className="font-inter font-normal text-base text-white">
                {(() => {
                  if (
                    !cauldronData?.data?.totalBorrow ||
                    !cauldronData?.data?.userBorrowPart ||
                    !cauldronData?.data?.mTokenDecimals ||
                    !cauldronData?.data?.BORROW_OPENING_FEE
                  ) {
                    return `${debtTokenToBorrowStr} ${cauldronData?.data.mTokenData?.symbol || 'mBTC'}`;
                  }
                  const currentDebt = cauldronData.data.totalBorrow.toElastic(cauldronData.data.userBorrowPart, true);
                  const additionalDebt = fromBigInt(debtTokenToBorrowBI, cauldronData.data.mTokenDecimals);
                  // Account for the borrow opening fee
                  const additionalDebtWithFee = additionalDebt.multipliedBy(
                    cauldronData.data.BORROW_OPENING_FEE.plus(1),
                  );
                  const totalAfterDebt = currentDebt.plus(additionalDebtWithFee);
                  return `${totalAfterDebt.toFixed(8)} ${cauldronData.data.mTokenData?.symbol || 'mBTC'}`;
                })()}
              </span>
            </div>

            {/* Leverage */}
            <div className="flex flex-row justify-between items-center w-full">
              <span className="font-inter font-normal text-base text-white/60">Leverage</span>
              <span className="font-inter font-normal text-base text-green-400">{leverage.toFixed(1)}x</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          className={`flex flex-row justify-center items-center px-5 py-3 gap-2.5 w-full h-14 rounded-xl border-none cursor-pointer font-inter font-medium text-lg leading-[150%] transition-all duration-300 mt-6 ${
            !isConnected ||
            isProcessing ||
            leverageError ||
            !isLeverageEnabled ||
            (!lendingAccountAddress || lendingAccountAddress === zeroAddress ? false : !depositAmount)
              ? 'bg-white/15 text-white/40 cursor-not-allowed opacity-50'
              : 'bg-white text-black hover:bg-white/90'
          }`}
          onClick={handleLeveragedDeposit}
          disabled={!isConnected || isProcessing || !!leverageError || !isLeverageEnabled}
        >
          {isProcessing
            ? 'Processing...'
            : !isConnected
              ? 'Connect Wallet'
              : !isLeverageEnabled
                ? 'Leverage Not Available'
                : !lendingAccountAddress || lendingAccountAddress === zeroAddress
                  ? 'Create Lending Account'
                  : !depositAmount
                    ? 'Enter Amount'
                    : !isApproved
                      ? 'Approve'
                      : leverage > MIN_LEVERAGE
                        ? `Execute ${leverage.toFixed(1)}x Leverage Flash Swap`
                        : 'Deposit'}
        </button>
      </>
    </>
  );
};

export default LeverageTab;
