import { useCauldronListData } from '@/hooks/cauldron';
import { useChainId } from '@/hooks/useChainId';
import { CauldronMetadataType } from '@/network/types';
import { usePrices } from '@/providers/PriceProvider';

import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { getRiskColor } from './utils';

interface StrategyData {
  id: string;

  // from metadata
  cauldronName: string;
  strategyName: string;
  strategyDescription: string;
  protocol: string;
  riskLevel: CauldronMetadataType['strategy']['riskLevel'];

  // from strategy data source...
  tvl: string;
  apr: string;

  // etc
  maxLeverage: string;
  myPosition?: string;
}

interface Stats {
  cumulativeFee7D: string;
  totalTradeVolume: string;
  tvl: string;
}

const StrategyList: React.FC = () => {
  const navigate = useNavigate();
  const { getChainPath } = useChainId();

  // Fetch data from contracts
  const cauldronListData = useCauldronListData();

  // Get unique token symbols from cauldron data
  const tokenSymbols = useMemo(() => {
    const symbols = new Set<string>();
    cauldronListData.forEach((cauldronData) => {
      const collateralSymbol = cauldronData.data?.collateralTokenData?.symbol;
      if (collateralSymbol) {
        // Add the actual token symbol - usePrices will handle mapping internally
        symbols.add(collateralSymbol);
      }
    });
    // Also add mBTC for any debt calculations if needed
    symbols.add('mBTC');
    return Array.from(symbols);
  }, [cauldronListData]);

  // Fetch prices for all tokens
  const { prices, loading: pricesLoading } = usePrices(tokenSymbols);

  // Transform contract data to Strategies
  const { strategies, stats } = useMemo(() => {
    const strategyList: StrategyData[] = [];

    cauldronListData.forEach((cauldronData) => {
      const { data, cauldronAddress, strategy, cauldron } = cauldronData;

      // Calculate max leverage based on collateralization rate if available
      let maxLeverage = '3x';
      if (data?.COLLATERIZATION_RATE) {
        const leverageValue = 1 / data.COLLATERIZATION_RATE.toNumber();
        maxLeverage = `${leverageValue.toFixed(1)}x`;
      } else if (cauldronData?.strategy.type === 'SmartChef') {
        maxLeverage = '5x'; // SmartChef typically allows higher leverage
      }

      // Calculate My Position with real prices
      let myPosition: string | undefined = undefined;
      if (data?.adapter__userSharesInAsset) {
        const collateralSymbol = data?.collateralTokenData?.symbol;
        // Get price directly using the collateral symbol
        const price = collateralSymbol ? prices.get(collateralSymbol) : undefined;

        if (price) {
          // Calculate USD value: amount * price
          const usdValue = data.adapter__userSharesInAsset.multipliedBy(price);
          myPosition = `$${usdValue.toFormat(2)}`;
        } else {
          // Fallback to showing amount if price not available
          myPosition = `${data.adapter__userSharesInAsset.toFormat(4)} ${collateralSymbol}`;
        }
      }

      // TODO: How to calculate TVL? Current impl uses total debts instaed of total deposited shares.
      //       Because we cannot retrive the total deposits becuase they're distributed in user lending accounts (unless using subgraph)
      // Calculate TVL with real prices
      let tvl = '$0';
      if (data?.totalBorrow) {
        const debtTokenSymbol = data?.mTokenData?.symbol;
        // Get price directly using the collateral symbol
        const price = debtTokenSymbol ? prices.get(debtTokenSymbol) : undefined;

        if (price) {
          // Calculate USD value: amount * price
          const usdValue = data.totalBorrow.elastic.multipliedBy(price);
          tvl = `$${usdValue.toFormat(0)}`;
        } else {
          // Fallback to raw value if price not available
          tvl = `$${data.totalBorrow.elastic.toFormat(0)}`;
        }
      }

      strategyList.push({
        id: cauldronAddress,
        cauldronName: cauldron.name,
        strategyName: strategy.name,
        strategyDescription: strategy.description,
        protocol: strategy.protocol,
        riskLevel: strategy.riskLevel,
        tvl: tvl,
        apr: data?.accrueInfo?.apy ? `${data.accrueInfo.apy.multipliedBy(100).toFixed(2)}%` : '0%',
        maxLeverage: maxLeverage,
        myPosition: myPosition,
      });
    });

    // Add fallback demo data if no strategies from contracts
    if (strategyList.length === 0) {
      strategyList.push({
        id: '1',
        strategyName: 'BTC Yield Optimizer',
        strategyDescription: 'Automated yield farming strategy',
        cauldronName: 'BTC-STABLE',
        protocol: 'Magni Finance',
        tvl: '$0',
        apr: '0%',
        maxLeverage: '3x',
        riskLevel: 'Medium' as const,
      });
    }

    // Calculate stats with real prices
    let totalTvl = 0;
    strategyList.forEach((strategy) => {
      // Extract numeric value from TVL string
      const tvlNumeric = parseFloat(strategy.tvl.replace('$', '').replace(',', '')) || 0;
      totalTvl += tvlNumeric;
    });

    const stats: Stats = {
      cumulativeFee7D: '$0',
      totalTradeVolume: '$0',
      tvl: totalTvl > 0 ? `$${totalTvl.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '$0',
    };

    return { strategies: strategyList, stats };
  }, [cauldronListData, prices]);

  return (
    <div className="flex flex-col items-start px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-8 lg:gap-21 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center w-full max-w-[1280px] gap-4 lg:gap-10">
        <h1 className="font-inter font-medium text-4xl sm:text-5xl lg:text-[68px] leading-[110%] lg:leading-[104%] text-white m-0">
          Deposit
        </h1>
        <p className="font-inter font-normal text-base sm:text-lg lg:text-xl leading-[150%] lg:text-right text-white/60 lg:max-w-[592px] m-0">
          Explore strategies that allow the use of leverage for enhanced returns.
        </p>
      </div>

      {/* Content Section */}
      <div className="flex flex-col items-start gap-8 sm:gap-12 lg:gap-20 w-full max-w-[1280px]">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 w-full">
          <div className="box-border flex flex-col items-start p-4 sm:p-5 lg:p-6 gap-2 lg:gap-3 min-h-[100px] lg:h-[120px] bg-black/40 border border-white/10 backdrop-blur-sm rounded-xl lg:rounded-2xl">
            <h3 className="font-inter font-normal text-sm lg:text-base leading-[150%] text-gray-400 m-0">
              Cumulative Fee (7D)
            </h3>
            <p className="font-inter font-medium text-2xl lg:text-[32px] leading-[120%] text-white m-0">
              {stats.cumulativeFee7D}
            </p>
          </div>

          <div className="box-border flex flex-col items-start p-4 sm:p-5 lg:p-6 gap-2 lg:gap-3 min-h-[100px] lg:h-[120px] bg-black/40 border border-white/10 backdrop-blur-sm rounded-xl lg:rounded-2xl">
            <h3 className="font-inter font-normal text-sm lg:text-base leading-[150%] text-gray-400 m-0">
              Total Trade Volume
            </h3>
            <p className="font-inter font-medium text-2xl lg:text-[32px] leading-[120%] text-white m-0">
              {stats.totalTradeVolume}
            </p>
          </div>

          <div className="box-border flex flex-col items-start p-4 sm:p-5 lg:p-6 gap-2 lg:gap-3 min-h-[100px] lg:h-[120px] bg-black/40 border border-white/10 backdrop-blur-sm rounded-xl lg:rounded-2xl sm:col-span-2 lg:col-span-1">
            <h3 className="font-inter font-normal text-sm lg:text-base leading-[150%] text-gray-400 m-0">TVL</h3>
            <p className="font-inter font-medium text-2xl lg:text-[32px] leading-[120%] text-white m-0">{stats.tvl}</p>
          </div>
        </div>

        {/* Description */}
        <p className="font-inter font-normal text-sm sm:text-base leading-[150%] text-white/60 m-0">
          Earn higher yields through leveraged strategies with managed risk.
        </p>

        {/* Strategy Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6 w-full">
          {strategies.map((strategy) => (
            <div
              key={strategy.id}
              className="box-border flex flex-col p-4 sm:p-5 lg:p-6 gap-3 lg:gap-4 bg-black/40 border border-white/10 backdrop-blur-sm rounded-xl lg:rounded-2xl hover:bg-black/60 transition-colors"
            >
              <div className="flex flex-col gap-2">
                <h3 className="font-inter font-medium text-lg lg:text-xl leading-[120%] text-white m-0">
                  {strategy.strategyName}
                </h3>
                <p className="font-inter font-normal text-xs lg:text-sm leading-[150%] text-gray-400 m-0">
                  {strategy.strategyDescription}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="font-inter font-normal text-sm text-gray-400">Cauldron</span>
                  <span className="font-inter font-normal text-sm text-white">{strategy.cauldronName}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-inter font-normal text-sm text-gray-400">Protocol</span>
                  <span className="font-inter font-normal text-sm text-white">{strategy.protocol}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-inter font-normal text-sm text-gray-400">TVL</span>
                  <span className="font-inter font-medium text-sm text-white">{strategy.tvl}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-inter font-normal text-sm text-gray-400">APR</span>
                  <span className="font-inter font-medium text-sm text-green-400">{strategy.apr}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-inter font-normal text-sm text-gray-400">Max Leverage</span>
                  <span className="font-inter font-medium text-sm text-white">{strategy.maxLeverage}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-inter font-normal text-sm text-gray-400">Risk Level</span>
                  <span className={`font-inter font-medium text-sm ${getRiskColor(strategy.riskLevel)}`}>
                    {strategy.riskLevel}
                  </span>
                </div>

                {strategy.myPosition && (
                  <div className="flex justify-between items-center pt-2 border-t border-white/10">
                    <span className="font-inter font-normal text-sm text-gray-400">My Position</span>
                    <span className="font-inter font-medium text-sm text-green-400">
                      {pricesLoading && !strategy.myPosition.includes('$') ? (
                        <span className="text-gray-400">Loading...</span>
                      ) : (
                        strategy.myPosition
                      )}
                    </span>
                  </div>
                )}
              </div>

              <button
                className="box-border flex flex-row justify-center items-center px-4 lg:px-6 py-2 lg:py-2.5 gap-2.5 w-full h-10 lg:h-12 border border-white/60 rounded-lg lg:rounded-xl bg-transparent cursor-pointer transition-all duration-300 font-inter font-medium text-sm lg:text-base leading-[150%] text-white hover:bg-white/10 hover:border-white hover:-translate-y-0.5 active:translate-y-0 mt-1 lg:mt-2"
                onClick={() => navigate(getChainPath(`deposit/${strategy.id}`))}
              >
                {strategy.myPosition ? 'Manage' : 'Deposit'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StrategyList;
