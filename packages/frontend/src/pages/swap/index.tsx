import GearIcon from '@/assets/icons/gear.svg';
import { useApproveSendTransaction, useTokenBalance } from '@/hooks/token';
import { useBestSwapPath, useUniswapSwap } from '@/hooks/uniswap';
import { TokenMetadataType } from '@/network/types';
import { useContractList } from '@/providers/ContractProvider';
import { usePrices } from '@/providers/PriceProvider';
import { notificationService } from '@/services/notification/notificationService';

import { formatUnits, parseUnits } from 'viem';
import { useAccount } from 'wagmi';

import BigNumber from 'bignumber.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import TokenSelector from './TokenSelector';

const SwapPage: React.FC = () => {
  const { address: accountAddress, isConnected } = useAccount();
  const { tokenList } = useContractList();

  // State for token selection
  const [fromToken, setFromToken] = useState<TokenMetadataType | null>(null);
  const [toToken, setToToken] = useState<TokenMetadataType | null>(null);
  const [showFromTokenSelector, setShowFromTokenSelector] = useState(false);
  const [showToTokenSelector, setShowToTokenSelector] = useState(false);

  // State for amounts
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');

  // State for swap settings
  const [showSettings, setShowSettings] = useState(false);
  const [slippageTolerance, setSlippageTolerance] = useState('0.5'); // 0.5%

  // State for validation
  const [insufficientBalance, setInsufficientBalance] = useState(false);

  // Initialize default tokens (mBTC as default)
  useEffect(() => {
    if (tokenList.length > 0 && !fromToken) {
      const mBTC = tokenList.find((t) => t.symbol === 'mBTC');
      if (mBTC) {
        setFromToken(mBTC);
        // Set a different token for "To" field
        const otherToken = tokenList.find((t) => t.symbol !== 'mBTC');
        if (otherToken) {
          setToToken(otherToken);
        }
      } else {
        // Fallback to first two tokens
        setFromToken(tokenList[0]);
        if (tokenList.length > 1) {
          setToToken(tokenList[1]);
        }
      }
    }
  }, [tokenList, fromToken]);

  // Get token balances
  const { balance: fromBalance } = useTokenBalance(
    fromToken?.address || '0x0000000000000000000000000000000000000000',
    accountAddress,
  );

  const { balance: toBalance } = useTokenBalance(
    toToken?.address || '0x0000000000000000000000000000000000000000',
    accountAddress,
  );

  // Validate balance when token or balance changes
  useEffect(() => {
    if (fromBalance && fromToken && fromAmount !== '') {
      try {
        const inputAmount = new BigNumber(fromAmount);
        const hasInsufficientBalance = inputAmount.isGreaterThan(fromBalance);
        setInsufficientBalance(hasInsufficientBalance);
      } catch {
        setInsufficientBalance(false);
      }
    } else {
      setInsufficientBalance(false);
    }
  }, [fromToken, fromBalance, fromAmount]);

  // Get token prices
  const tokenSymbols = useMemo(() => {
    const symbols: string[] = [];
    if (fromToken) symbols.push(fromToken.symbol);
    if (toToken) symbols.push(toToken.symbol);
    return symbols;
  }, [fromToken, toToken]);

  const { prices } = usePrices(tokenSymbols);

  // Calculate USD values
  const fromUsdValue = useMemo(() => {
    if (!fromToken || !fromAmount || fromAmount === '0') return '0';
    const price = prices.get(fromToken.symbol);
    if (!price) return '0';

    try {
      const amount = new BigNumber(fromAmount);
      const usdValue = amount.multipliedBy(price);
      return usdValue.toFormat(2);
    } catch {
      return '0';
    }
  }, [fromAmount, fromToken, prices]);

  const toUsdValue = useMemo(() => {
    if (!toToken || !toAmount || toAmount === '0') return '0';
    const price = prices.get(toToken.symbol);
    if (!price) return '0';

    try {
      const amount = new BigNumber(toAmount);
      const usdValue = amount.multipliedBy(price);
      return usdValue.toFormat(2);
    } catch {
      return '0';
    }
  }, [toAmount, toToken, prices]);

  // Get swap quote
  const amountIn = useMemo(() => {
    if (!fromToken || !fromAmount || fromAmount === '0') return 0n;
    try {
      return parseUnits(fromAmount, fromToken.decimals);
    } catch {
      return 0n;
    }
  }, [fromAmount, fromToken]);

  // Get the best swap path (direct or through mBTC)
  const {
    isMultihop,
    directPool,
    inToIntermediatePool,
    intermediateTokenToOutPool,
    intermediateToken,
    intermediateTokenAddress,
    estimatedOutput,
    firstHopOutput,
    isLoading: pathLoading,
  } = useBestSwapPath(fromToken?.address, toToken?.address, amountIn);

  const quote = estimatedOutput;

  // Calculate exchange rate
  const exchangeRate = useMemo(() => {
    if (!fromToken || !toToken || !quote || amountIn === 0n) {
      return null;
    }

    try {
      // Calculate rate: 1 fromToken = X toToken
      const oneUnit = parseUnits('1', fromToken.decimals);
      const rateRaw = (quote * oneUnit) / amountIn;
      const rate = formatUnits(rateRaw, toToken.decimals);

      // Get USD price for 1 unit of fromToken
      const toPrice = prices.get(toToken.symbol);
      const usdValue = toPrice
        ? (
            (Number(formatUnits(quote, toToken.decimals)) / Number(formatUnits(amountIn, fromToken.decimals))) *
            toPrice
          ).toFixed(2)
        : null;

      return {
        rate: parseFloat(rate).toFixed(6),
        fromSymbol: fromToken.symbol,
        toSymbol: toToken.symbol,
        usdValue,
      };
    } catch {
      return null;
    }
  }, [fromToken, toToken, quote, amountIn, prices]);

  // Update to amount when quote changes
  useEffect(() => {
    if (quote && toToken) {
      const formatted = formatUnits(quote, toToken.decimals);
      setToAmount(formatted);
    }
  }, [quote, toToken]);

  // Get Uniswap router address
  const { uniswapMap } = useContractList();
  const routerAddress = uniswapMap.swapRouter02;

  // Approve token hook
  const approveTx = useApproveSendTransaction(
    fromToken?.address || '0x0000000000000000000000000000000000000000',
    routerAddress as `0x${string}`,
    amountIn,
  );

  // Calculate minimum amount out with slippage
  const minAmountOut = useMemo(() => {
    if (!quote) return 0n;
    const slippage = parseFloat(slippageTolerance) / 100; // Convert to decimal
    return BigInt(Math.floor(Number(quote) * (1 - slippage)));
  }, [quote, slippageTolerance]);

  // Swap functionality
  const { sendTransaction: executeSwap, status: swapStatus } = useUniswapSwap(
    fromToken?.address || '0x0000000000000000000000000000000000000000',
    toToken?.address || '0x0000000000000000000000000000000000000000',
    amountIn,
    minAmountOut,
    {
      isMultihop,
      directPool,
      inToIntermediatePool: inToIntermediatePool,
      intermediateTokenToOutPool: intermediateTokenToOutPool,
      intermediateTokenAddress: intermediateTokenAddress,
    },
  );

  const handleSwap = useCallback(async () => {
    if (!fromToken || !toToken || !fromAmount || !isConnected) {
      notificationService.warning('Invalid swap', 'Please fill in all fields and connect your wallet');
      return;
    }

    if (!directPool && !isMultihop) {
      notificationService.error('No liquidity', 'No liquidity pool found for this token pair, even through mBTC');
      return;
    }

    try {
      // Check if approval is needed first
      if (approveTx.shouldApprove) {
        notificationService.info('Approval Required', 'Please approve token spending first');
        await approveTx.sendTransaction();
        notificationService.success('Approval Successful', 'Token approved for swapping');
      }

      // Execute the swap
      await executeSwap();

      // Reset form after successful swap
      setFromAmount('');
      setToAmount('');
      notificationService.success('Swap successful', 'Your tokens have been swapped');
    } catch (error: any) {
      console.error('Swap failed:', error);
      notificationService.error('Swap failed', error?.message || 'Failed to execute swap');
    }
  }, [fromToken, toToken, fromAmount, isConnected, directPool, isMultihop, approveTx, executeSwap]);

  const handleFromAmountChange = (value: string) => {
    // Allow only valid number input
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setFromAmount(value);

      // Validate against balance
      if (fromBalance && fromToken && value !== '') {
        try {
          const inputAmount = new BigNumber(value);
          const hasInsufficientBalance = inputAmount.isGreaterThan(fromBalance);
          setInsufficientBalance(hasInsufficientBalance);
        } catch {
          setInsufficientBalance(false);
        }
      } else {
        setInsufficientBalance(false);
      }
    }
  };

  const handleSwapTokens = () => {
    // Swap the tokens
    const tempToken = fromToken;
    setFromToken(toToken);
    setToToken(tempToken);

    // Swap the amounts
    const tempAmount = fromAmount;
    setFromAmount(toAmount);
    setToAmount(tempAmount);

    // Reset validation state
    setInsufficientBalance(false);
  };

  const handleMaxClick = () => {
    if (fromBalance && fromToken) {
      setFromAmount(fromBalance.toString());
      setInsufficientBalance(false); // Max balance can never exceed balance
    }
  };

  const formatBalance = (balance: BigNumber | undefined, decimals = 6) => {
    if (!balance) return '0.000000';
    const formatted = balance.toFormat(decimals);
    return formatted;
  };

  const isSwapDisabled =
    !isConnected ||
    !fromToken ||
    !toToken ||
    !fromAmount ||
    fromAmount === '0' ||
    swapStatus === 'pending' ||
    approveTx.status === 'pending' ||
    pathLoading ||
    insufficientBalance;

  return (
    <div className="flex flex-col items-center px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-8 lg:gap-21 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center w-full max-w-[628px] gap-4 lg:gap-10">
        <h1 className="font-inter font-medium text-4xl sm:text-5xl lg:text-[68px] leading-[110%] lg:leading-[104%] text-white m-0">
          Swap
        </h1>
      </div>

      {/* Swap Card */}
      <div className="flex flex-col gap-5 w-full max-w-[628px]">
        {/* From Input */}
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <span className="text-white font-medium text-base">From</span>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              aria-label="Settings"
            >
              <img src={GearIcon} alt="Settings" width={20} height={20} />
            </button>
          </div>

          <div className="bg-white/10 rounded-2xl p-4 pb-4">
            <div className="flex justify-between items-center mb-4">
              <input
                type="text"
                value={fromAmount}
                onChange={(e) => handleFromAmountChange(e.target.value)}
                placeholder="0"
                className="bg-transparent text-2xl font-medium text-white placeholder-white/40 outline-none w-full"
              />
              <button
                onClick={() => setShowFromTokenSelector(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-600 hover:bg-white/5 transition-colors min-w-[120px]"
              >
                {fromToken ? (
                  <>
                    {fromToken.logoUrl ? (
                      <img
                        src={fromToken.logoUrl}
                        alt={fromToken.symbol}
                        className="w-6 h-6 rounded-full"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`w-6 h-6 rounded-full bg-gray-300 ${fromToken.logoUrl ? 'hidden' : ''}`} />
                    <span className="text-white font-medium">{fromToken.symbol}</span>
                  </>
                ) : (
                  <span className="text-white/60">Select token</span>
                )}
                <svg width="12" height="7" viewBox="0 0 12 7" fill="none">
                  <path d="M1 1L6 6L11 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400">${fromUsdValue}</span>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">
                  {formatBalance(fromBalance)} {fromToken?.symbol || ''}
                </span>
                <button
                  onClick={handleMaxClick}
                  className="p-1 hover:bg-white/10 rounded transition-colors"
                  aria-label="Use max balance"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="2" y="2" width="12" height="12" rx="1" stroke="rgba(255, 255, 255, 0.6)" strokeWidth="1" />
                    <rect x="2" y="5" width="12" height="6" fill="rgba(255, 255, 255, 0.6)" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Balance Error Message */}
            {insufficientBalance && (
              <div className="text-red-400 text-sm mt-2">
                Insufficient balance. You have {formatBalance(fromBalance)} {fromToken?.symbol || ''}
              </div>
            )}
          </div>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center items-center">
          <button
            onClick={handleSwapTokens}
            className="p-2.5 bg-white rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Swap tokens"
          >
            <svg width="12" height="16" viewBox="0 0 12 16" fill="none">
              <path d="M6 0L6 16" stroke="#010101" strokeWidth="1.5" />
              <path d="M1 11L6 16L11 11" stroke="#010101" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M1 5L6 0L11 5" stroke="#010101" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* To Input */}
        <div className="flex flex-col gap-4">
          <span className="text-white font-medium text-base">To</span>

          <div className="bg-white/10 rounded-2xl p-4 pb-4">
            <div className="flex justify-between items-center mb-4">
              <input
                type="text"
                value={toAmount}
                placeholder="0"
                className="bg-transparent text-2xl font-medium text-white/60 placeholder-white/40 outline-none w-full cursor-not-allowed"
                disabled={true}
                readOnly={true}
              />
              <button
                onClick={() => setShowToTokenSelector(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-600 hover:bg-white/5 transition-colors min-w-[120px]"
              >
                {toToken ? (
                  <>
                    {toToken.logoUrl ? (
                      <img
                        src={toToken.logoUrl}
                        alt={toToken.symbol}
                        className="w-6 h-6 rounded-full"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`w-6 h-6 rounded-full bg-gray-300 ${toToken.logoUrl ? 'hidden' : ''}`} />
                    <span className="text-white font-medium">{toToken.symbol}</span>
                  </>
                ) : (
                  <span className="text-white/60">Select token</span>
                )}
                <svg width="12" height="7" viewBox="0 0 12 7" fill="none">
                  <path d="M1 1L6 6L11 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400">${toUsdValue}</span>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">
                  {formatBalance(toBalance)} {toToken?.symbol || ''}
                </span>
                <button
                  className="p-1 hover:bg-white/10 rounded transition-colors opacity-0 pointer-events-none"
                  aria-label="Hidden"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="2" y="2" width="12" height="12" rx="1" stroke="rgba(255, 255, 255, 0.6)" strokeWidth="1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="bg-white/5 rounded-xl p-4 mt-2">
            <div className="flex justify-between items-center mb-3">
              <span className="text-white font-medium">Slippage Tolerance</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={slippageTolerance}
                  onChange={(e) => setSlippageTolerance(e.target.value)}
                  className="bg-white/10 rounded-lg px-3 py-1 text-white text-sm w-20 outline-none"
                />
                <span className="text-gray-400 text-sm">%</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSlippageTolerance('0.1')}
                className={`px-3 py-1 rounded-lg text-sm ${slippageTolerance === '0.1' ? 'bg-white/20 text-white' : 'bg-white/10 text-gray-400'}`}
              >
                0.1%
              </button>
              <button
                onClick={() => setSlippageTolerance('0.5')}
                className={`px-3 py-1 rounded-lg text-sm ${slippageTolerance === '0.5' ? 'bg-white/20 text-white' : 'bg-white/10 text-gray-400'}`}
              >
                0.5%
              </button>
              <button
                onClick={() => setSlippageTolerance('1.0')}
                className={`px-3 py-1 rounded-lg text-sm ${slippageTolerance === '1.0' ? 'bg-white/20 text-white' : 'bg-white/10 text-gray-400'}`}
              >
                1.0%
              </button>
            </div>
          </div>
        )}

        {/* Swap Button */}
        <button
          onClick={handleSwap}
          disabled={isSwapDisabled}
          className={`
            w-full py-4 rounded-xl font-medium text-lg transition-all
            ${
              isSwapDisabled
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                : 'bg-white text-black hover:bg-gray-100 active:scale-[0.98]'
            }
          `}
        >
          {!isConnected
            ? 'Connect Wallet'
            : insufficientBalance
              ? 'Insufficient Balance'
              : approveTx.shouldApprove
                ? 'Approve & Swap'
                : swapStatus === 'pending'
                  ? 'Swapping...'
                  : approveTx.status === 'pending'
                    ? 'Approving...'
                    : pathLoading
                      ? 'Getting quote...'
                      : isMultihop
                        ? 'Swap (via mBTC)'
                        : 'Swap'}
        </button>

        {/* Exchange Rate Display */}
        {exchangeRate && (
          <div className="flex justify-between items-center px-2">
            <div className="flex items-center gap-2">
              <span className="text-[#CCCCCC] text-sm">
                1 {exchangeRate.fromSymbol} ≈ {exchangeRate.rate} {exchangeRate.toSymbol}
              </span>
              {exchangeRate.usdValue && <span className="text-[#676767] text-sm">(${exchangeRate.usdValue})</span>}
            </div>
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              className="cursor-pointer hover:opacity-70 transition-opacity"
            >
              <path d="M5 7.5L10 12.5L15 7.5" stroke="#999999" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        )}

        {/* Multihop Info */}
        {isMultihop && (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-blue-400 text-sm">
            ℹ️ This swap will route through {intermediateToken?.symbol || 'mBTC'} for better liquidity
          </div>
        )}
      </div>

      {/* Token Selectors */}
      <TokenSelector
        isOpen={showFromTokenSelector}
        onClose={() => setShowFromTokenSelector(false)}
        onSelect={(token) => {
          // Check if the selected token is the same as the current toToken
          if (toToken && token.address === toToken.address) {
            // Switch tokens - move current fromToken to toToken
            setToToken(fromToken);
            setFromToken(token);
            // Also switch amounts
            const tempAmount = fromAmount;
            setFromAmount(toAmount);
            setToAmount(tempAmount);
          } else {
            setFromToken(token);
          }
          setShowFromTokenSelector(false);
        }}
        selectedToken={fromToken}
        otherToken={toToken}
        title="Select a token"
      />

      <TokenSelector
        isOpen={showToTokenSelector}
        onClose={() => setShowToTokenSelector(false)}
        onSelect={(token) => {
          // Check if the selected token is the same as the current fromToken
          if (fromToken && token.address === fromToken.address) {
            // Switch tokens - move current toToken to fromToken
            setFromToken(toToken);
            setToToken(token);
            // Also switch amounts
            const tempAmount = fromAmount;
            setFromAmount(toAmount);
            setToAmount(tempAmount);
          } else {
            setToToken(token);
          }
          setShowToTokenSelector(false);
        }}
        selectedToken={toToken}
        otherToken={fromToken}
        title="Select a token"
      />
    </div>
  );
};

export default SwapPage;
