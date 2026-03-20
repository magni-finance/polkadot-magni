import { TokenSelectorProps } from '@/components/TokenSelectorProps';
import { useTokenBalances } from '@/hooks/token';
import { useContractList } from '@/providers/ContractProvider';
import { usePrices } from '@/providers/PriceProvider';

import BigNumber from 'bignumber.js';
import React, { useMemo, useState } from 'react';

const TokenSelector: React.FC<TokenSelectorProps> = ({
  isOpen,
  onClose,
  onSelect,
  selectedToken,
  otherToken,
  title = 'Select a token',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { tokenList } = useContractList();
  const { balances } = useTokenBalances();

  // Get token symbols for price fetching
  const tokenSymbols = useMemo(() => {
    return tokenList.map((token) => token.symbol);
  }, [tokenList]);

  const { prices } = usePrices(tokenSymbols);

  // Filter tokens based on search
  const filteredTokens = useMemo(() => {
    return tokenList.filter((token) => {
      // Filter by search query
      const query = searchQuery.toLowerCase();
      return token.symbol.toLowerCase().includes(query);
    });
  }, [tokenList, searchQuery]);

  // Sort tokens by balance (highest first)
  const sortedTokens = useMemo(() => {
    return [...filteredTokens].sort((a, b) => {
      const balanceA = balances?.find((bal) => bal.result && tokenList[balances.indexOf(bal)]?.address === a.address);
      const balanceB = balances?.find((bal) => bal.result && tokenList[balances.indexOf(bal)]?.address === b.address);

      const amountA = balanceA?.result || new BigNumber(0);
      const amountB = balanceB?.result || new BigNumber(0);

      // Get USD values
      const priceA = prices.get(a.symbol);
      const priceB = prices.get(b.symbol);

      if (priceA && priceB) {
        const usdA = amountA.multipliedBy(priceA);
        const usdB = amountB.multipliedBy(priceB);
        return usdB.minus(usdA).toNumber();
      }

      return amountB.minus(amountA).toNumber();
    });
  }, [filteredTokens, balances, tokenList, prices]);

  const formatBalance = (balance: BigNumber | undefined, decimals = 4) => {
    if (!balance || balance.isZero()) return '0';
    if (balance.isLessThan(0.0001)) return '<0.0001';
    return balance.toFormat(decimals);
  };

  const formatUsdValue = (balance: BigNumber | undefined, symbol: string) => {
    if (!balance || balance.isZero()) return '$0';

    const price = prices.get(symbol);
    if (!price) return '$0';

    const usdValue = balance.multipliedBy(price);
    if (usdValue.isLessThan(0.01)) return '<$0.01';
    return `$${usdValue.toFormat(2)}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-[20px]" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-[#232934] rounded-3xl p-7 w-full max-w-[480px] max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-center mb-8 relative">
          <h2 className="text-white text-base font-normal">{title}</h2>
          <button
            onClick={onClose}
            className="absolute right-0 p-2 hover:bg-white/10 rounded-lg transition-colors"
            aria-label="Close"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M1 1L11 11M1 11L11 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name or paste address"
            className="w-full bg-white/5 rounded-xl px-4 py-3 text-white placeholder-gray-500 outline-none focus:bg-white/10 transition-colors"
            autoFocus
          />
        </div>

        {/* Token List */}
        <div className="flex-1 overflow-y-auto -mx-2 px-2">
          <div className="flex flex-col gap-1">
            {sortedTokens.map((token) => {
              const balance = balances?.find((bal) => tokenList[balances.indexOf(bal)]?.address === token.address);
              const tokenBalance = balance?.result || new BigNumber(0);
              const isSelected = selectedToken?.address === token.address;

              return (
                <button
                  key={token.address}
                  onClick={() => onSelect(token)}
                  className={`
                    flex items-center justify-between p-4 rounded-xl transition-all
                    ${isSelected ? 'bg-white/10 border border-white/20' : 'hover:bg-white/5 border border-transparent'}
                  `}
                >
                  <div className="flex items-center gap-3">
                    {token.logoUrl ? (
                      <img
                        src={token.logoUrl}
                        alt={token.symbol}
                        className="w-7 h-7 rounded-full"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`w-7 h-7 rounded-full bg-gray-300 ${token.logoUrl ? 'hidden' : ''}`} />
                    <div className="text-left">
                      <div className="text-white text-xl font-medium">{token.symbol}</div>
                      <div className="text-gray-400 text-sm">{token.symbol}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-gray-300 text-lg">{formatBalance(tokenBalance)}</div>
                    <div className="text-gray-500 text-sm">{formatUsdValue(tokenBalance, token.symbol)}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {sortedTokens.length === 0 && <div className="text-center text-gray-400 mt-8">No tokens found</div>}
        </div>

        {/* Bottom Button */}
        <div className="mt-6">
          <button
            onClick={onClose}
            className="w-full py-3 bg-white text-black rounded-xl font-medium hover:bg-gray-100 transition-colors"
          >
            Select
          </button>
        </div>
      </div>
    </div>
  );
};

export default TokenSelector;
