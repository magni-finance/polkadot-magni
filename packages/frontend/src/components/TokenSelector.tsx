import { TokenMetadataType } from '@/network/types';

import React, { useState } from 'react';

interface TokenSelectorProps {
  tokens: TokenMetadataType[];
  selectedToken: TokenMetadataType | null;
  onTokenSelect: (token: TokenMetadataType) => void;
  label?: string;
  className?: string;
}

const TokenSelector: React.FC<TokenSelectorProps> = ({
  tokens,
  selectedToken,
  onTokenSelect,
  label = 'Select Token',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleTokenSelect = (token: TokenMetadataType) => {
    onTokenSelect(token);
    setIsOpen(false);
  };

  // Don't render selector if only one token is available
  if (tokens.length <= 1) {
    const token = tokens[0];
    if (!token) return null;

    return (
      <div className={`flex flex-row items-center gap-2 ${className}`}>
        <span className="font-inter font-medium text-xl text-white">{token.symbol}</span>
        {token.logoUrl ? (
          <img
            src={token.logoUrl}
            alt={token.symbol}
            className="w-6 h-6 rounded-full"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}
        <div className={`w-6 h-6 bg-white/20 rounded-full ${token.logoUrl ? 'hidden' : ''}`}></div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex flex-row items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all cursor-pointer"
      >
        {selectedToken ? (
          <>
            <span className="font-inter font-medium text-lg text-white">{selectedToken.symbol}</span>
            {selectedToken.logoUrl ? (
              <img
                src={selectedToken.logoUrl}
                alt={selectedToken.symbol}
                className="w-5 h-5 rounded-full"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <div className={`w-5 h-5 bg-white/20 rounded-full ${selectedToken.logoUrl ? 'hidden' : ''}`}></div>
          </>
        ) : (
          <span className="font-inter font-normal text-white/60">{label}</span>
        )}
        <svg
          className={`w-4 h-4 text-white/60 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-lg shadow-xl z-50 overflow-hidden">
          {tokens.map((token) => (
            <button
              key={token.address}
              onClick={() => handleTokenSelect(token)}
              className={`w-full flex flex-row items-center gap-3 px-4 py-3 hover:bg-white/5 transition-all ${
                selectedToken?.address === token.address ? 'bg-white/10' : ''
              }`}
            >
              {token.logoUrl ? (
                <img
                  src={token.logoUrl}
                  alt={token.symbol}
                  className="w-6 h-6 rounded-full"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
              ) : null}
              <div className={`w-6 h-6 bg-white/20 rounded-full ${token.logoUrl ? 'hidden' : ''}`}></div>
              <div className="flex flex-col items-start">
                <span className="font-inter font-medium text-white">{token.symbol}</span>
                <span className="font-inter font-normal text-xs text-white/40">
                  {token.address.slice(0, 6)}...{token.address.slice(-4)}
                </span>
              </div>
              {selectedToken?.address === token.address && (
                <svg className="w-4 h-4 text-green-400 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default TokenSelector;
