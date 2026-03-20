import { useTokenBalance } from '@/hooks';
import { useCalidronData } from '@/hooks/cauldron';
import { useLendingAccount } from '@/hooks/lending-account';
import { useBestUniswapPool } from '@/hooks/uniswap';
import { calculateCollateralRatio, calculateMaxBorrow, calculateMaxWithdraw } from '@/lib/calc';
import { formatTokenAmount } from '@/lib/convert';
import type { TokenMetadataType } from '@/network/types';
import { useContractList } from '@/providers/ContractProvider';
import { usePrices } from '@/providers/PriceProvider';

import { zeroAddress } from 'viem';
import { useAccount } from 'wagmi';

import BigNumber from 'bignumber.js';
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import BorrowTab from './tabs/borrow';
import DepositTab from './tabs/deposit';
import LeverageTab from './tabs/leverage';
import RepayTab from './tabs/repay';
import WithdrawTab from './tabs/withdraw';
import { StrategyInfo, UserPosition } from './types';
import { getRiskColor } from './utils';

const StrategyDetail: React.FC = () => {
  const { cauldronAddress } = useParams<{ cauldronAddress: string }>();
  const { isConnected } = useAccount();
  const [searchParams, setSearchParams] = useSearchParams();

  // Valid tab types
  type TabType = 'deposit' | 'withdraw' | 'leverage' | 'borrow' | 'repay';
  const validTabs: TabType[] = ['deposit', 'withdraw', 'leverage', 'borrow', 'repay'];

  // Get initial tab from URL query parameter, default to 'deposit' if invalid or not present
  const getInitialTab = (): TabType => {
    const tabParam = searchParams.get('tab');
    if (tabParam && validTabs.includes(tabParam as TabType)) {
      return tabParam as TabType;
    }
    return 'deposit';
  };

  const [activeTab, setActiveTab] = useState<TabType>(getInitialTab());
  const [collateralBalance, setCollateralBalance] = useState('0.000000');
  const [userBorrowAmount, setUserBorrowAmount] = useState('0.000000'); // User's borrowed amount (debt)
  const [debtBalance, setDebtBalance] = useState('0.000000'); // User's mBTC wallet balance for repay

  // Fetch real cauldron data
  const { cauldronList, tokenList } = useContractList();
  const rawCauldronData = useCalidronData(cauldronAddress || '0x0000000000000000000000000000000000000000');
  const cauldronData = cauldronAddress ? rawCauldronData : undefined;

  // Fetch token balances
  const collateralAddress =
    cauldronData?.data?.collateralTokenData?.address || '0x0000000000000000000000000000000000000000';
  const [selectedCollateralToken, setSelectedCollateralToken] = useState<TokenMetadataType | null>(null);

  // Initialize selected token when cauldron data loads
  useEffect(() => {
    if (cauldronData?.data?.collateralTokenData && !selectedCollateralToken) {
      setSelectedCollateralToken(cauldronData.data.collateralTokenData);
    }
  }, [cauldronData?.data?.collateralTokenData]); // eslint-disable-line react-hooks/exhaustive-deps

  const collateralTokenBalance = useTokenBalance(collateralAddress);
  const mBTCToken = tokenList?.find((t) => t.symbol === 'mBTC');
  const mBTCBalance = useTokenBalance(mBTCToken?.address || '0x0000000000000000000000000000000000000000');

  // Get lending account
  const lendingAccount = useLendingAccount();

  // Find the cauldron info from the list
  const cauldronInfo = useMemo(() => {
    if (!cauldronAddress || !cauldronList) return null;
    return cauldronList.find((c) => c.cauldronAddress.toLowerCase() === cauldronAddress.toLowerCase());
  }, [cauldronAddress, cauldronList]);

  // Get token symbols for price fetching
  const tokenSymbols = useMemo(() => {
    const symbols = new Set<string>();
    const collateralSymbol = cauldronData?.data?.collateralTokenData?.symbol;
    if (collateralSymbol) {
      // Add the actual token symbol - usePrices will handle mapping internally
      symbols.add(collateralSymbol);
    }
    // Add all available collateral tokens for multi-collateral support
    if (cauldronInfo?.collateralTokens) {
      cauldronInfo.collateralTokens.forEach((token) => {
        if (token.symbol) {
          symbols.add(token.symbol);
        }
      });
    }
    // Always include mBTC for debt calculations
    symbols.add('mBTC');
    return Array.from(symbols);
  }, [cauldronData?.data?.collateralTokenData?.symbol, cauldronInfo?.collateralTokens]);

  // Fetch prices for tokens (mapping handled internally)
  const { prices } = usePrices(tokenSymbols);

  // Get adapter address for the cauldron
  const adapterAddress = cauldronData?.data?.adapter || zeroAddress;

  // Check for Uniswap V3 pools between selected token (or cauldron's collateral) and mBTC tokens
  // This is used to determine if leverage functionality should be available
  // Use selected token when available, otherwise fallback to cauldron's collateral token
  const poolTokenA = selectedCollateralToken?.address || cauldronData?.data?.collateralTokenData?.address;
  const poolTokenB = cauldronData?.data?.mTokenData?.address;

  // Debug logging for pool selection
  useEffect(() => {
    console.log('Pool selection tokens:', {
      selectedToken: selectedCollateralToken?.symbol,
      selectedAddress: selectedCollateralToken?.address,
      tokenA: poolTokenA,
      tokenB: poolTokenB,
    });
  }, [selectedCollateralToken, poolTokenA, poolTokenB]);

  const { pool: bestUniswapPool, isLoading: isLoadingPools } = useBestUniswapPool(
    poolTokenA,
    poolTokenB,
    selectedCollateralToken?.decimals || cauldronData?.data?.collateralTokenData?.decimals,
    cauldronData?.data?.mTokenData?.decimals,
  );

  // Determine if leverage tab should be enabled
  // Leverage is only available if there's a Uniswap V3 pool with liquidity
  const isLeverageEnabled = useMemo(() => {
    // If we're still loading pools, default to disabled
    if (isLoadingPools) return true;

    // Enable leverage only if we found a pool with liquidity
    return bestUniswapPool !== null && bestUniswapPool.liquidity !== undefined && bestUniswapPool.liquidity > 0n;
  }, [bestUniswapPool, isLoadingPools]);

  // Determine strategy type from metadata or name
  const strategyType = useMemo(() => {
    if (!cauldronInfo) return 'Unknown';
    return cauldronInfo.strategy.type;
  }, [cauldronInfo]);

  // Create strategy info from real data
  const strategyInfo: StrategyInfo = useMemo(() => {
    if (!cauldronData?.data?.collateralTokenData || !cauldronInfo) {
      return {
        name: 'Loading...',
        type: 'Strategy',
        collateralToken: 'Token',
        debtToken: 'mBTC',
        apr: '0.0%',
        tvl: '$0',
        liquidationRatio: '75%',
        borrowFee: '0.0%',
        interestRate: '0.0%',
      };
    }

    // Get token symbols - the metadata doesn't have symbol, so use the data from chain
    const collateralSymbol = cauldronData.data.collateralTokenData?.symbol || 'Unknown';
    const debtSymbol = cauldronData.data.mTokenData?.symbol || 'mBTC';

    const apr = cauldronData.data.accrueInfo?.apy
      ? `${cauldronData.data.accrueInfo.apy.multipliedBy(100).toFixed(2)}%`
      : '0.0%';

    // TODO: How to calculate TVL? Current impl uses total debts instaed of total deposited shares.
    //       Because we cannot retrive the total deposits becuase they're distributed in user lending accounts (unless using subgraph)
    // Calculate TVL with real prices
    let tvl = '$0';
    if (cauldronData.data?.totalBorrow) {
      const debtTokenSymbol = cauldronData.data?.mTokenData?.symbol;
      // Get price directly using the collateral symbol
      const price = debtTokenSymbol ? prices.get(debtTokenSymbol) : undefined;

      if (price) {
        // Calculate USD value: amount * price
        const usdValue = cauldronData.data.totalBorrow.elastic.multipliedBy(price);
        tvl = `$${usdValue.toFormat(0)}`;
      } else {
        // Fallback to raw value if price not available
        tvl = `$${cauldronData.data.totalBorrow.elastic.toFormat(0)}`;
      }
    }

    const interestRate = cauldronData.data.accrueInfo?.INTEREST_PER_SECOND
      ? `${cauldronData.data.accrueInfo.INTEREST_PER_SECOND.multipliedBy(100).toFixed(2)}%`
      : '0.0%';

    // Calculate max leverage based on COLLATERIZATION_RATE
    const collateralizationRate = cauldronData.data.COLLATERIZATION_RATE;
    const borrowFee = cauldronData.data.BORROW_OPENING_FEE
      ? `${cauldronData.data.BORROW_OPENING_FEE.multipliedBy(100).toFixed(2)}%`
      : '0.0%';

    // Get strategy name from metadata or construct it
    const strategyName = cauldronInfo.strategy?.name;

    return {
      name: strategyName,
      type: strategyType,
      collateralToken: collateralSymbol,
      debtToken: debtSymbol,
      apr: apr,
      tvl: tvl,
      liquidationRatio: collateralizationRate ? `${collateralizationRate.multipliedBy(100).toNumber()}%` : '75%',
      borrowFee: borrowFee,
      interestRate: interestRate,
    };
  }, [
    cauldronData?.data.collateralTokenData,
    cauldronData?.data.mTokenData?.symbol,
    cauldronData?.data?.accrueInfo?.apy,
    cauldronData?.data?.accrueInfo?.INTEREST_PER_SECOND,
    cauldronData?.data.totalBorrow,
    cauldronData?.data.COLLATERIZATION_RATE,
    cauldronData?.data.BORROW_OPENING_FEE,
    cauldronInfo,
    strategyType,
    prices,
  ]);

  // Uniswap flash swap logic has been moved to the leverage tab component

  // Create user position from real data
  const userPosition: UserPosition | null = useMemo(() => {
    if (!isConnected || !cauldronData?.data?.adapter__userSharesInAsset) return null;

    const userCollateral = cauldronData.data.adapter__userSharesInAsset;
    const userBorrowPart = cauldronData.data.userBorrowPart;
    const totalBorrow = cauldronData.data.totalBorrow;

    if (!userCollateral || userCollateral.isZero()) return null;

    // Calculate user's borrow amount from part using toElastic
    const userBorrowAmount =
      userBorrowPart && totalBorrow && !userBorrowPart.isZero()
        ? totalBorrow.toElastic(userBorrowPart, false)
        : BigNumber(0);

    // Calculate available to borrow: collateral / exchangeRate * LTV(%) / (100% + opening fee(%))
    const exchangeRate = cauldronData.data.exchangeRate;
    const collateralizationRate = cauldronData.data.COLLATERIZATION_RATE;
    const borrowOpeningFee = cauldronData.data.BORROW_OPENING_FEE || BigNumber(0);
    let availableToBorrow = '0.0 mBTC';

    if (exchangeRate && collateralizationRate && userCollateral) {
      const maxBorrow = calculateMaxBorrow(
        userCollateral,
        userBorrowAmount,
        exchangeRate,
        collateralizationRate,
        borrowOpeningFee,
        cauldronData?.data?.mTokenData?.decimals || 8,
      );
      availableToBorrow = maxBorrow.isGreaterThan(0)
        ? `${formatTokenAmount(maxBorrow, strategyInfo.debtToken, { tokenList })} ${strategyInfo.debtToken}`
        : `0.0 ${strategyInfo.debtToken}`;
    }

    const ratioBigNumber = calculateCollateralRatio(userCollateral, userBorrowAmount, exchangeRate ?? new BigNumber(0));

    // Calculate collateral ratio (debt value / collateral value)
    let collateralRatio = '0%';
    if (userBorrowAmount && !userBorrowAmount.isZero() && exchangeRate) {
      collateralRatio = `${ratioBigNumber.toFixed(2)}%`;
    }

    // Calculate available to withdraw
    let availableToWithdraw = '0.0';
    if (userCollateral && collateralizationRate && exchangeRate && ratioBigNumber.isLessThan(100)) {
      // Calculate withdrawable amount based on remaining collateral ratio
      const withdrawableAmount = calculateMaxWithdraw(
        userCollateral,
        userBorrowAmount,
        exchangeRate,
        collateralizationRate,
        cauldronData?.data?.collateralTokenData?.decimals ?? 18,
      );
      availableToWithdraw = `${formatTokenAmount(withdrawableAmount, strategyInfo.collateralToken, { tokenList })} ${strategyInfo.collateralToken}`;
    }

    return {
      collateralDeposited: userCollateral
        ? `${formatTokenAmount(userCollateral, strategyInfo.collateralToken, { tokenList })} ${strategyInfo.collateralToken}`
        : `0.0 ${strategyInfo.collateralToken}`,
      debtBorrowed: userBorrowAmount
        ? `${formatTokenAmount(userBorrowAmount, strategyInfo.debtToken, { tokenList })} ${strategyInfo.debtToken}`
        : `0.0 ${strategyInfo.debtToken}`,
      liquidationPrice: '$0', // Would need price oracle data
      availableToBorrow: availableToBorrow,
      availableToWithdraw: availableToWithdraw,
      collateralRatio: collateralRatio,
    };
  }, [
    isConnected,
    cauldronData?.data.adapter__userSharesInAsset,
    cauldronData?.data.userBorrowPart,
    cauldronData?.data.totalBorrow,
    cauldronData?.data.exchangeRate,
    cauldronData?.data.COLLATERIZATION_RATE,
    cauldronData?.data.BORROW_OPENING_FEE,
    cauldronData?.data?.mTokenData?.decimals,
    cauldronData?.data?.collateralTokenData?.decimals,
    strategyInfo.collateralToken,
    strategyInfo.debtToken,
    tokenList,
  ]);

  // Update URL query parameter when tab changes
  useEffect(() => {
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.set('tab', activeTab);
      return newParams;
    });
  }, [activeTab, setSearchParams]);

  useEffect(() => {
    // Update balances
    if (collateralTokenBalance?.balance) {
      const tokenSymbol = cauldronData?.data?.collateralTokenData?.symbol;
      setCollateralBalance(formatTokenAmount(collateralTokenBalance.balance, tokenSymbol, { tokenList }));
    }
  }, [collateralTokenBalance?.balance, cauldronData?.data?.collateralTokenData?.symbol, tokenList]);

  useEffect(() => {
    // Update user's borrowed amount
    if (cauldronData?.data?.userBorrowPart && cauldronData?.data?.totalBorrow) {
      const userBorrowAmountCalc = cauldronData.data.totalBorrow.toElastic(cauldronData.data.userBorrowPart, false);
      setUserBorrowAmount(formatTokenAmount(userBorrowAmountCalc, strategyInfo.debtToken, { tokenList }));
    } else {
      setUserBorrowAmount('0.000000');
    }
  }, [cauldronData?.data.userBorrowPart, cauldronData?.data.totalBorrow, tokenList, strategyInfo.debtToken]);

  useEffect(() => {
    // Update mBTC wallet balance for repay
    if (mBTCBalance?.balance) {
      setDebtBalance(formatTokenAmount(mBTCBalance.balance, strategyInfo.debtToken, { tokenList }));
    } else {
      setDebtBalance('0.000000');
    }
  }, [mBTCBalance?.balance, strategyInfo.debtToken, tokenList]);

  // All handlers have been moved to their respective tab components
  // The tabs now manage their own state and transactions

  // Show loading state
  if (cauldronAddress && (!cauldronData || cauldronData.isPending)) {
    return (
      <div className="flex flex-col items-center justify-center px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-4 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
        <div className="text-white text-xl lg:text-2xl">Loading Strategy data...</div>
        <div className="text-white/60 text-sm lg:text-base">Strategy Address: {cauldronAddress}</div>
      </div>
    );
  }

  // Show error state
  if (cauldronData?.error) {
    return (
      <div className="flex flex-col items-center justify-center px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-4 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
        <div className="text-white text-xl lg:text-2xl">Error loading strategy data</div>
        <div className="text-white/60 text-sm lg:text-base">Strategy Address: {cauldronAddress}</div>
        <div className="text-red-400 text-xs lg:text-sm">Error: {cauldronData.error.message || 'Unknown error'}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-8 lg:gap-21 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-end w-full max-w-[1280px] gap-6 lg:gap-10">
        <div className="flex flex-col gap-2">
          <h1 className="font-inter font-medium text-3xl sm:text-4xl lg:text-[68px] leading-[110%] lg:leading-[104%] text-white m-0">
            {strategyInfo.name}
          </h1>
          <div className="flex flex-col gap-1">
            <span className="font-inter font-normal text-lg text-white/60">{strategyInfo.type}</span>
            {/* Show description from metadata if available */}
            {cauldronInfo && 'strategy' in cauldronInfo && cauldronInfo.strategy?.description && (
              <span className="font-inter font-normal text-sm text-white/50 max-w-[500px]">
                {cauldronInfo.strategy.description}
              </span>
            )}
            {/* Show risk level from metadata if available */}
            {cauldronInfo && 'strategy' in cauldronInfo && cauldronInfo.strategy?.riskLevel && (
              <div className="flex flex-row items-center gap-2 mt-1">
                <span className="font-inter font-normal text-sm text-white/60">Risk Level:</span>
                <span className={`font-inter font-medium text-sm ${getRiskColor(cauldronInfo.strategy.riskLevel)}`}>
                  {cauldronInfo.strategy.riskLevel}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-row items-center py-2 gap-8 lg:gap-[60px]">
          <div className="flex flex-col items-start lg:items-end gap-1">
            <span className="font-inter font-normal text-sm lg:text-base leading-[104%] lg:text-right text-white/60">
              TVL
            </span>
            <span className="font-inter font-medium text-xl lg:text-[28px] leading-[104%] lg:text-right text-white">
              {strategyInfo.tvl}
            </span>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-1">
            <span className="font-inter font-normal text-sm lg:text-base leading-[104%] lg:text-right text-white/60">
              APR
            </span>
            <span className="font-inter font-medium text-xl lg:text-[28px] leading-[104%] lg:text-right text-green-400">
              {strategyInfo.apr}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-20 w-full max-w-[1280px]">
        {/* Left Column - Strategy Info */}
        <div className="flex flex-col justify-center items-start gap-6 lg:gap-9 w-full lg:w-[440px]">
          {/* Strategy Info Card */}
          <div className="flex flex-col items-start p-6 sm:p-8 lg:p-10 lg:px-11 lg:pb-12 gap-6 lg:gap-8 w-full bg-white/10 rounded-xl lg:rounded-[20px]">
            <h3 className="font-inter font-medium text-xl leading-[104%] text-white m-0">Cauldron Parameters</h3>
            <div className="flex flex-col gap-4 w-full">
              {/* Show protocol from metadata if available */}
              {cauldronInfo && 'strategy' in cauldronInfo && cauldronInfo.strategy?.protocol && (
                <div className="flex flex-row justify-between items-center w-full">
                  <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Protocol</span>
                  <span className="font-inter font-normal text-base leading-[104%] text-white">
                    {cauldronInfo.strategy.protocol}
                  </span>
                </div>
              )}
              <div className="flex flex-row justify-between items-center w-full">
                <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Collateral Asset</span>
                <span className="font-inter font-normal text-base leading-[104%] text-white">
                  {strategyInfo.collateralToken}
                </span>
              </div>
              <div className="flex flex-row justify-between items-center w-full">
                <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Debt Asset</span>
                <span className="font-inter font-normal text-base leading-[104%] text-white">
                  {strategyInfo.debtToken}
                </span>
              </div>
              <div className="flex flex-row justify-between items-center w-full">
                <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Liquidation Ratio</span>
                <span className="font-inter font-normal text-base leading-[104%] text-white">
                  {strategyInfo.liquidationRatio}
                </span>
              </div>
              <div className="flex flex-row justify-between items-center w-full">
                <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Borrow Fee</span>
                <span className="font-inter font-normal text-base leading-[104%] text-white">
                  {strategyInfo.borrowFee}
                </span>
              </div>
              <div className="flex flex-row justify-between items-center w-full">
                <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Interest Rate</span>
                <span className="font-inter font-normal text-base leading-[104%] text-white">
                  {strategyInfo.interestRate}
                </span>
              </div>
              <div className="flex flex-row justify-between items-center w-full">
                <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Exchange Rate</span>
                <span className="font-inter font-normal text-base leading-[104%] text-white">
                  {cauldronData?.data?.exchangeRate ? cauldronData.data.exchangeRate.toFormat(4) : '1.0000'}{' '}
                  <span className="text-white/60 text-sm">
                    {strategyInfo.debtToken}/{strategyInfo.collateralToken}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* My Position Card */}
          {isConnected && userPosition && (
            <div className="flex flex-col items-start p-6 sm:p-8 lg:p-10 lg:px-11 lg:pb-12 gap-6 lg:gap-8 w-full bg-white/10 rounded-xl lg:rounded-[20px]">
              <h3 className="font-inter font-medium text-lg lg:text-xl leading-[104%] text-white m-0">My Position</h3>
              <div className="flex flex-col gap-4 w-full">
                <div className="flex flex-row justify-between items-center w-full">
                  <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Collateral</span>
                  <span className="font-inter font-normal text-base leading-[104%] text-white">
                    {userPosition.collateralDeposited}
                  </span>
                </div>
                <div className="flex flex-row justify-between items-center w-full">
                  <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Borrowed</span>
                  <span className="font-inter font-normal text-base leading-[104%] text-white">
                    {userPosition.debtBorrowed}
                  </span>
                </div>
                <div className="h-px bg-white/10 w-full" />
                <div className="flex flex-row justify-between items-center w-full">
                  <span className="font-inter font-normal text-sm leading-[104%] text-white/60">Collateral Ratio</span>
                  <span
                    className={`font-inter font-medium text-base leading-[104%] ${
                      userPosition.collateralRatio === '0%'
                        ? 'text-green-400'
                        : parseFloat(userPosition.collateralRatio) < 50
                          ? 'text-green-400'
                          : parseFloat(userPosition.collateralRatio) < 70
                            ? 'text-yellow-400'
                            : 'text-red-400'
                    }`}
                  >
                    {userPosition.collateralRatio}
                  </span>
                </div>
                <div className="flex flex-row justify-between items-center w-full">
                  <span className="font-inter font-normal text-sm leading-[104%] text-white/60">
                    Available to Borrow
                  </span>
                  <span className="font-inter font-normal text-base leading-[104%] text-white">
                    {userPosition.availableToBorrow}
                  </span>
                </div>
                <div className="flex flex-row justify-between items-center w-full">
                  <span className="font-inter font-normal text-sm leading-[104%] text-white/60">
                    Available to Withdraw
                  </span>
                  <span className="font-inter font-normal text-base leading-[104%] text-white">
                    {userPosition.availableToWithdraw}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Action Panel */}
        <div className="flex flex-col items-start gap-4 lg:gap-6 flex-1 w-full">
          {/* Tab Selector - Responsive without scroll */}
          <div className="flex flex-row items-center justify-between w-full">
            <button
              className={`font-inter text-sm sm:text-base lg:text-xl leading-[104%] transition-all cursor-pointer flex-1 text-center px-1 ${
                activeTab === 'deposit' ? 'text-white font-medium' : 'text-white/40 font-normal hover:text-white/60'
              }`}
              onClick={() => setActiveTab('deposit')}
            >
              Deposit
            </button>
            <span className="text-white/20 mx-1 hidden sm:inline">|</span>
            <button
              className={`font-inter text-sm sm:text-base lg:text-xl leading-[104%] transition-all cursor-pointer flex-1 text-center px-1 ${
                activeTab === 'withdraw' ? 'text-white font-medium' : 'text-white/40 font-normal hover:text-white/60'
              }`}
              onClick={() => setActiveTab('withdraw')}
            >
              Withdraw
            </button>
            <span className="text-white/20 mx-1 hidden sm:inline">|</span>
            <button
              className={`font-inter text-sm sm:text-base lg:text-xl leading-[104%] transition-all flex-1 text-center px-1 ${
                activeTab === 'leverage'
                  ? 'text-white font-medium cursor-pointer'
                  : 'text-white/40 font-normal hover:text-white/60 cursor-pointer'
              }`}
              onClick={() => setActiveTab('leverage')}
              title={!isLeverageEnabled ? 'No liquidity pools available for leverage' : undefined}
            >
              Leverage
            </button>
            <span className="text-white/20 mx-1 hidden sm:inline">|</span>
            <button
              className={`font-inter text-sm sm:text-base lg:text-xl leading-[104%] transition-all cursor-pointer flex-1 text-center px-1 ${
                activeTab === 'borrow' ? 'text-white font-medium' : 'text-white/40 font-normal hover:text-white/60'
              }`}
              onClick={() => setActiveTab('borrow')}
            >
              Borrow
            </button>
            <span className="text-white/20 mx-1 hidden sm:inline">|</span>
            <button
              className={`font-inter text-sm sm:text-base lg:text-xl leading-[104%] transition-all cursor-pointer flex-1 text-center px-1 ${
                activeTab === 'repay' ? 'text-white font-medium' : 'text-white/40 font-normal hover:text-white/60'
              }`}
              onClick={() => setActiveTab('repay')}
            >
              Repay
            </button>
          </div>

          <div className="flex flex-col items-start p-4 sm:p-6 lg:p-8 gap-6 lg:gap-8 w-full bg-white/5 rounded-xl lg:rounded-[20px]">
            {/* Deposit Tab */}
            {activeTab === 'deposit' && (
              <DepositTab
                collateralBalance={collateralBalance}
                collateralTokenBalance={collateralTokenBalance}
                isConnected={isConnected}
                lendingAccountAddress={lendingAccount.address}
                adapterAddress={adapterAddress}
                strategyInfo={strategyInfo}
                cauldronData={cauldronData}
                prices={prices}
                availableCollateralTokens={cauldronInfo?.collateralTokens}
                selectedCollateralToken={selectedCollateralToken}
                setSelectedCollateralToken={setSelectedCollateralToken}
              />
            )}

            {/* Withdraw Tab */}
            {activeTab === 'withdraw' && (
              <WithdrawTab
                isConnected={isConnected}
                lendingAccountAddress={lendingAccount.address}
                adapterAddress={adapterAddress}
                collateralTokenBalance={collateralTokenBalance}
                strategyInfo={strategyInfo}
                cauldronData={cauldronData}
                userPosition={userPosition || undefined}
                prices={prices}
              />
            )}

            {/* Leverage Tab */}
            {activeTab === 'leverage' && (
              <LeverageTab
                isLeverageEnabled={isLeverageEnabled}
                isConnected={isConnected}
                collateralBalance={collateralBalance}
                lendingAccountAddress={lendingAccount.address}
                adapterAddress={adapterAddress}
                cauldronAddress={cauldronAddress || ''}
                collateralTokenBalance={collateralTokenBalance}
                mBTCBalance={mBTCBalance}
                bestUniswapPool={bestUniswapPool}
                cauldronData={cauldronData}
                strategyInfo={strategyInfo}
                userPosition={userPosition || undefined}
                prices={prices}
                availableCollateralTokens={cauldronInfo?.collateralTokens}
                selectedCollateralToken={selectedCollateralToken}
                setSelectedCollateralToken={setSelectedCollateralToken}
              />
            )}

            {/* Borrow Tab */}
            {activeTab === 'borrow' && (
              <BorrowTab
                isConnected={isConnected}
                cauldronAddress={cauldronAddress || ''}
                mBTCBalance={mBTCBalance}
                cauldronData={cauldronData}
                userPosition={userPosition || undefined}
                strategyInfo={strategyInfo}
                prices={prices}
              />
            )}

            {/* Repay Tab */}
            {activeTab === 'repay' && (
              <RepayTab
                isConnected={isConnected}
                cauldronAddress={cauldronAddress || ''}
                userBorrowAmount={userBorrowAmount}
                debtBalance={debtBalance}
                strategyInfo={strategyInfo}
                userPosition={userPosition || undefined}
                cauldronData={cauldronData}
                mBTCBalance={mBTCBalance}
                mBTCToken={mBTCToken}
                tokenList={tokenList}
                prices={prices}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StrategyDetail;
