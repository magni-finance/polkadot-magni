import { useChainId } from '@/hooks';
import { useCauldronListData } from '@/hooks/cauldron';
import { useCreateAccountSendTransaction, useLendingAccount } from '@/hooks/lending-account';
import { useContractList } from '@/providers/ContractProvider';
import { usePrices } from '@/providers/PriceProvider';
import { useNotifications } from '@/services/notification';

import { useAccount } from 'wagmi';

import React, { useMemo, useState } from 'react';

interface PositionData {
  cauldronName: string;
  cauldronAddress: string;
  collateralToken: string;
  collateralAmount: string;
  collateralValue: string;
  debtAmount: string;
  debtValue: string;
  collateralRatio: string;
  apr: string;
  isLPPool: boolean;
}

const PortfolioPage: React.FC = () => {
  const { getChainPath } = useChainId();
  const { isConnected, address } = useAccount();
  const { tokenList } = useContractList();
  const lendingAccount = useLendingAccount();
  const cauldronListData = useCauldronListData();
  const createAccountTx = useCreateAccountSendTransaction();
  const { notify } = useNotifications();
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  // Get unique token symbols for price fetching
  const tokenSymbols = useMemo(() => {
    const symbols = new Set<string>();
    cauldronListData.forEach((cauldron) => {
      const collateralSymbol = cauldron.data?.collateralTokenData?.symbol;
      if (collateralSymbol) {
        // Add the actual token symbol - usePrices will handle mapping internally
        symbols.add(collateralSymbol);
      }
    });
    // Always include mBTC for debt calculations
    symbols.add('mBTC');
    return Array.from(symbols);
  }, [cauldronListData]);

  // Fetch prices for all tokens (mapping handled internally)
  const { prices, loading: pricesLoading } = usePrices(tokenSymbols);

  // Calculate total portfolio value and positions
  const portfolioData = useMemo(() => {
    if (!isConnected || !cauldronListData) {
      return {
        totalCollateralValue: '$0',
        totalDebtValue: '$0',
        netValue: '$0',
        positions: [] as PositionData[],
      };
    }

    let totalCollateralUSD = 0;
    let totalDebtUSD = 0;
    const positions: PositionData[] = [];

    cauldronListData.forEach((cauldron) => {
      // Check if user has a position in this cauldron
      const userCollateral = cauldron.data?.adapter__userSharesInAsset;
      const userDebt = cauldron.data?.userBorrowPart;

      if (userCollateral && !userCollateral.isZero()) {
        const collateralToken = tokenList?.find(
          (t) => t.address.toLowerCase() === cauldron.data?.collateral?.toLowerCase(),
        );

        // Calculate collateral ratio
        let collateralRatio = '0%';
        if (userDebt && !userDebt.isZero() && userCollateral && !userCollateral.isZero()) {
          const ratio = userDebt.dividedBy(userCollateral).multipliedBy(100);
          collateralRatio = `${ratio.toFixed(2)}%`;
        } else if (userCollateral && !userCollateral.isZero() && (!userDebt || userDebt.isZero())) {
          collateralRatio = '0%';
        }

        // Get APR
        const apr = cauldron.data?.accrueInfo?.apy
          ? `${cauldron.data.accrueInfo.apy.multipliedBy(100).toFixed(2)}%`
          : '0.0%';

        // Calculate USD values with real prices
        const collateralSymbol = collateralToken?.symbol;
        // Get price directly using the collateral symbol
        const price = collateralSymbol ? prices.get(collateralSymbol) : undefined;

        let collateralValue = '$0';
        let debtValue = '$0';

        if (price) {
          // Calculate collateral value in USD
          const collateralUSD = userCollateral.multipliedBy(price);
          collateralValue = `$${collateralUSD.toFormat(2)}`;
          totalCollateralUSD += collateralUSD.toNumber();

          // Calculate debt value in USD (using mBTC price which maps to BTC internally)
          if (userDebt && !userDebt.isZero()) {
            const mbtcPrice = prices.get('mBTC');
            if (mbtcPrice) {
              const debtUSD = userDebt.multipliedBy(mbtcPrice);
              debtValue = `$${debtUSD.toFormat(2)}`;
              totalDebtUSD += debtUSD.toNumber();
            }
          }
        } else {
          // Fallback to showing amounts if price not available
          collateralValue = `${userCollateral.toFormat(4)} ${collateralSymbol}`;
          if (userDebt && !userDebt.isZero()) {
            debtValue = `${userDebt.toFormat(4)} mBTC`;
          }
        }

        positions.push({
          cauldronName: cauldron.name || 'Unknown Strategy',
          cauldronAddress: cauldron.cauldronAddress,
          collateralToken: collateralToken?.symbol || 'Unknown',
          collateralAmount: userCollateral.toFormat(6),
          collateralValue: collateralValue,
          debtAmount: userDebt ? userDebt.toFormat(6) : '0',
          debtValue: debtValue,
          collateralRatio: collateralRatio,
          apr: apr,
          isLPPool: false, // Treat all as strategies now
        });
      }
    });

    return {
      totalCollateralValue: `$${totalCollateralUSD.toLocaleString()}`,
      totalDebtValue: `$${totalDebtUSD.toLocaleString()}`,
      netValue: `$${(totalCollateralUSD - totalDebtUSD).toLocaleString()}`,
      positions,
      lpPoolPositions: [],
      strategyPositions: positions,
    };
  }, [isConnected, cauldronListData, tokenList, prices]) as {
    totalCollateralValue: string;
    totalDebtValue: string;
    netValue: string;
    positions: PositionData[];
    lpPoolPositions: PositionData[];
    strategyPositions: PositionData[];
  };

  const handleCreateAccount = async () => {
    try {
      setIsCreatingAccount(true);
      notify.transactionPending('Create Account', 'Creating your lending account...');
      await createAccountTx.sendTransaction();
      notify.success('Account Created', 'Your lending account has been created successfully', 'Account');
    } catch (error: any) {
      notify.transactionError('Create Account', error?.message || 'Failed to create lending account');
    } finally {
      setIsCreatingAccount(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-6 lg:gap-8 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
        <h1 className="font-inter font-medium text-3xl sm:text-4xl lg:text-[48px] leading-[110%] lg:leading-[104%] text-white text-center">
          Portfolio
        </h1>
        <p className="font-inter font-normal text-base lg:text-xl text-white/60 text-center">
          Please connect your wallet to view your portfolio
        </p>
      </div>
    );
  }

  if (!lendingAccount.address || lendingAccount.address === '0x0000000000000000000000000000000000000000') {
    return (
      <div className="flex flex-col items-center justify-center px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-6 lg:gap-8 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
        <h1 className="font-inter font-medium text-3xl sm:text-4xl lg:text-[48px] leading-[110%] lg:leading-[104%] text-white text-center">
          Portfolio
        </h1>
        <p className="font-inter font-normal text-base lg:text-xl text-white/60 text-center max-w-md">
          Please create a lending account to start building your portfolio
        </p>
        <button
          onClick={handleCreateAccount}
          disabled={isCreatingAccount || createAccountTx.status !== 'idle'}
          className="box-border flex flex-row justify-center items-center px-6 lg:px-8 py-3 lg:py-4 gap-2.5 h-12 lg:h-14 border-2 border-white rounded-xl bg-white/10 cursor-pointer transition-all duration-300 font-inter font-semibold text-base lg:text-lg leading-[150%] text-white hover:bg-white hover:text-black hover:scale-105 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-white/10 disabled:hover:text-white active:scale-95"
        >
          {isCreatingAccount ? 'Creating Account...' : 'Create Lending Account'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-8 lg:gap-12 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
      {/* Header */}
      <div className="flex flex-col gap-2 lg:gap-4 w-full">
        <h1 className="font-inter font-medium text-3xl sm:text-4xl lg:text-[68px] leading-[110%] lg:leading-[104%] text-white m-0">
          Portfolio
        </h1>
        <p className="font-inter font-normal text-base lg:text-lg text-white/60">
          Track and manage your positions across all strategies
        </p>
      </div>

      {/* Portfolio Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6 w-full">
        <div className="flex flex-col items-start p-6 lg:p-8 gap-2 lg:gap-4 bg-white/10 rounded-xl lg:rounded-[20px]">
          <span className="font-inter font-normal text-sm lg:text-base text-white/60">Total Collateral</span>
          <span className="font-inter font-medium text-2xl lg:text-[36px] leading-[120%] lg:leading-[104%] text-white">
            {pricesLoading && portfolioData.totalCollateralValue === '$0'
              ? 'Loading...'
              : portfolioData.totalCollateralValue}
          </span>
        </div>

        <div className="flex flex-col items-start p-6 lg:p-8 gap-2 lg:gap-4 bg-white/10 rounded-xl lg:rounded-[20px]">
          <span className="font-inter font-normal text-sm lg:text-base text-white/60">Total Debt</span>
          <span className="font-inter font-medium text-2xl lg:text-[36px] leading-[120%] lg:leading-[104%] text-white">
            {portfolioData.totalDebtValue}
          </span>
        </div>

        <div className="flex flex-col items-start p-6 lg:p-8 gap-2 lg:gap-4 bg-white/10 rounded-xl lg:rounded-[20px]">
          <span className="font-inter font-normal text-sm lg:text-base text-white/60">Net Value</span>
          <span className="font-inter font-medium text-2xl lg:text-[36px] leading-[120%] lg:leading-[104%] text-green-400">
            {portfolioData.netValue}
          </span>
        </div>
      </div>

      {/* Positions Table */}
      <div className="flex flex-col gap-4 lg:gap-6 w-full">
        <h2 className="font-inter font-medium text-xl lg:text-[28px] leading-[110%] lg:leading-[104%] text-white">
          Strategy Positions
        </h2>

        {portfolioData.positions.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 lg:p-16 bg-white/5 rounded-xl lg:rounded-[20px] w-full">
            <p className="font-inter font-normal text-lg lg:text-xl text-white/60">No active positions</p>
            <p className="font-inter font-normal text-sm lg:text-base text-white/40 mt-2 text-center">
              Start by depositing into a strategy to build your portfolio
            </p>
          </div>
        ) : (
          <>
            <div className="hidden lg:flex flex-col w-full bg-white/5 rounded-[20px] overflow-hidden">
              {/* Desktop Table Header */}
              <div className="flex flex-row items-center px-8 py-6 bg-white/5 border-b border-white/10">
                <div className="flex-1 font-inter font-medium text-sm text-white/60">Strategy</div>
                <div className="w-[150px] font-inter font-medium text-sm text-white/60 text-right">Collateral</div>
                <div className="w-[150px] font-inter font-medium text-sm text-white/60 text-right">Debt</div>
                <div className="w-[120px] font-inter font-medium text-sm text-white/60 text-right">
                  Collateral Ratio
                </div>
                <div className="w-[80px] font-inter font-medium text-sm text-white/60 text-right">APR</div>
                <div className="w-[100px]"></div>
              </div>

              {/* Desktop Table Rows */}
              {portfolioData.positions.map((position, index) => (
                <div
                  key={position.cauldronAddress}
                  className={`flex flex-row items-center px-8 py-6 hover:bg-white/5 transition-colors ${
                    index < portfolioData.positions.length - 1 ? 'border-b border-white/5' : ''
                  }`}
                >
                  <div className="flex-1 flex flex-col gap-1">
                    <span className="font-inter font-medium text-base text-white">{position.cauldronName}</span>
                    <span className="font-inter font-normal text-sm text-white/40">
                      {position.collateralToken} Strategy
                    </span>
                  </div>

                  <div className="w-[150px] flex flex-col gap-1 text-right">
                    <span className="font-inter font-normal text-base text-white">{position.collateralAmount}</span>
                    <span className="font-inter font-normal text-sm text-white/40">{position.collateralToken}</span>
                  </div>

                  <div className="w-[150px] flex flex-col gap-1 text-right">
                    <span className="font-inter font-normal text-base text-white">{position.debtAmount}</span>
                    <span className="font-inter font-normal text-sm text-white/40">mBTC</span>
                  </div>

                  <div className="w-[120px] text-right">
                    <span
                      className={`font-inter font-medium text-base ${
                        position.collateralRatio === '0%'
                          ? 'text-green-400'
                          : parseFloat(position.collateralRatio) < 50
                            ? 'text-green-400'
                            : parseFloat(position.collateralRatio) < 75
                              ? 'text-yellow-400'
                              : 'text-red-400'
                      }`}
                    >
                      {position.collateralRatio}
                    </span>
                  </div>

                  <div className="w-[80px] text-right">
                    <span className="font-inter font-normal text-base text-green-400">{position.apr}</span>
                  </div>

                  <div className="w-[100px] flex justify-end">
                    <button
                      onClick={() => {
                        window.location.href = getChainPath(`deposit/${position.cauldronAddress}`);
                      }}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg font-inter font-medium text-sm text-white transition-colors"
                    >
                      Manage
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Card View */}
            <div className="flex lg:hidden flex-col gap-4">
              {portfolioData.positions.map((position) => (
                <div key={position.cauldronAddress} className="bg-white/5 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-inter font-medium text-base text-white">{position.cauldronName}</span>
                    <span className="font-inter font-normal text-sm text-white/40">
                      {position.collateralToken} Strategy
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="font-inter font-normal text-xs text-white/60">Collateral</span>
                      <span className="font-inter font-normal text-sm text-white">{position.collateralAmount}</span>
                      <span className="font-inter font-normal text-xs text-white/40">{position.collateralToken}</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="font-inter font-normal text-xs text-white/60">Debt</span>
                      <span className="font-inter font-normal text-sm text-white">{position.debtAmount}</span>
                      <span className="font-inter font-normal text-xs text-white/40">mBTC</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="font-inter font-normal text-xs text-white/60">Collateral Ratio</span>
                      <span
                        className={`font-inter font-medium text-sm ${
                          position.collateralRatio === '0%'
                            ? 'text-green-400'
                            : parseFloat(position.collateralRatio) < 50
                              ? 'text-green-400'
                              : parseFloat(position.collateralRatio) < 75
                                ? 'text-yellow-400'
                                : 'text-red-400'
                        }`}
                      >
                        {position.collateralRatio}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="font-inter font-normal text-xs text-white/60">APR</span>
                      <span className="font-inter font-normal text-sm text-green-400">{position.apr}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      window.location.href = getChainPath(`deposit/${position.cauldronAddress}`);
                    }}
                    className="w-full px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg font-inter font-medium text-sm text-white transition-colors"
                  >
                    Manage
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Account Info */}
      <div className="flex flex-col gap-3 lg:gap-4 w-full mt-4 lg:mt-8">
        <h3 className="font-inter font-medium text-lg lg:text-xl text-white/60">Account Information</h3>
        <div className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
            <span className="font-inter font-normal text-xs lg:text-sm text-white/60">Wallet Address:</span>
            <span className="font-inter font-normal text-xs lg:text-sm text-white font-mono break-all">{address}</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
            <span className="font-inter font-normal text-xs lg:text-sm text-white/60">Lending Account:</span>
            <span className="font-inter font-normal text-xs lg:text-sm text-white font-mono break-all">
              {lendingAccount.address}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortfolioPage;
