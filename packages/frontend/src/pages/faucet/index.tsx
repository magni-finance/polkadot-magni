import { useMintSendTransaction, useTokenBalance } from '@/hooks';
import { TokenMetadataType } from '@/network/types';
import { useContractList } from '@/providers/ContractProvider';
import { useNotifications } from '@/services/notification';
import { coredao_testnet, kaia_testnet, moonbase_alpha } from '@/wagmi';

import { zeroAddress } from 'viem';
import { parseUnits } from 'viem';
import { useAccount, useConnect } from 'wagmi';

import React, { useState } from 'react';

const Faucet: React.FC = () => {
  const account = useAccount();
  const { connectors, connectAsync } = useConnect();
  const { tokenList, chainId } = useContractList();
  const [mintingTokens, setMintingTokens] = useState<Set<string>>(new Set());
  const [mintAmounts, setMintAmounts] = useState<Record<string, string>>({});

  // Filter only mocked tokens that can be minted
  const faucetTokens = tokenList.filter((token) => 'mocked' in token && (token as any).mocked === true);

  const handleMintAmountChange = (tokenAddress: string, value: string) => {
    // Only allow positive numbers and decimals
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setMintAmounts((prev) => ({
        ...prev,
        [tokenAddress]: value,
      }));
    }
  };

  const { notify } = useNotifications();

  const TokenRow: React.FC<{ token: TokenMetadataType }> = ({ token }) => {
    const balance = useTokenBalance(token.address);
    const mintAmount = mintAmounts[token.address] || '100';

    let parsedAmount = 0n;
    try {
      if (mintAmount && parseFloat(mintAmount) > 0) {
        parsedAmount = parseUnits(mintAmount, token.decimals);
      }
    } catch (e) {
      // Invalid amount, keep as 0n
    }

    const mint = useMintSendTransaction(
      token.mocked ? token.address : zeroAddress,
      parsedAmount,
      [balance.queryKey],
      () => {
        setMintingTokens((prev) => {
          const newSet = new Set(prev);
          newSet.delete(token.address);
          return newSet;
        });
        // Success notification
        notify.success(
          `${mintAmount} ${token.symbol} Minted`,
          `Successfully minted ${mintAmount} ${token.symbol} to your wallet`,
          'Faucet',
        );
      },
    );

    const handleMint = async () => {
      if (!mint.sendTransaction || parsedAmount === 0n) return;

      setMintingTokens((prev) => new Set(prev).add(token.address));

      // Pending notification
      notify.transactionPending('Mint', `Minting ${mintAmount} ${token.symbol}...`);

      try {
        await mint.sendTransaction();
      } catch (error: any) {
        // Error is already notified in the hook
        setMintingTokens((prev) => {
          const newSet = new Set(prev);
          newSet.delete(token.address);
          return newSet;
        });
      }
    };

    const isMinting = mintingTokens.has(token.address) || mint.status === 'pending';

    return (
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-6 bg-white/5 rounded-xl sm:rounded-2xl hover:bg-white/[0.07] transition-colors">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            {token.logoUrl ? (
              <img
                src={token.logoUrl}
                alt={token.symbol}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center ${token.logoUrl ? 'hidden' : ''}`}
            >
              <span className="text-white font-bold text-xs sm:text-sm">{token.symbol.charAt(0)}</span>
            </div>
            <div>
              <h3 className="font-inter font-medium text-lg sm:text-xl text-white">{token.symbol}</h3>
              <p className="font-inter text-xs sm:text-sm text-white/40">Test Token</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6 w-full sm:w-auto">
          <div className="flex flex-col sm:items-end">
            <span className="font-inter text-xs sm:text-sm text-white/40">Your Balance</span>
            <span className="font-inter font-medium text-base sm:text-lg text-white">
              {balance.balance?.toFormat(2) || '0.00'} {token.symbol}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <input
              type="text"
              value={mintAmounts[token.address] || '100'}
              onChange={(e) => handleMintAmountChange(token.address, e.target.value)}
              className="w-24 sm:w-32 px-3 sm:px-4 py-2 sm:py-2.5 bg-white/10 border border-white/20 rounded-lg sm:rounded-xl text-sm sm:text-base text-white placeholder-white/40 focus:outline-none focus:border-white/40 transition-colors"
              placeholder="Amount"
              disabled={isMinting}
            />

            <button
              onClick={handleMint}
              disabled={isMinting || parsedAmount === 0n}
              className={`px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-inter font-medium text-sm sm:text-base transition-all duration-300 min-w-[100px] sm:min-w-[120px] ${
                isMinting || parsedAmount === 0n
                  ? 'bg-white/10 text-white/40 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 hover:-translate-y-0.5 active:translate-y-0'
              }`}
            >
              {isMinting ? 'Minting...' : 'Mint'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (!account.isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-96px)] py-10 sm:py-20 px-4">
        <div className="max-w-md text-center">
          <h1 className="font-inter font-bold text-3xl sm:text-4xl lg:text-5xl text-white mb-4 sm:mb-6">
            Connect Your Wallet
          </h1>
          <p className="font-inter text-base sm:text-lg text-white/60 mb-6 sm:mb-8">
            Please connect your wallet to access the test token faucet
          </p>
          {/* <div className="flex flex-col gap-3">
            {connectors.map((connector) => (
              <button
                key={connector.uid}
                onClick={() => connectAsync({ connector })}
                className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-inter font-medium text-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
              >
                Connect with {connector.name}
              </button>
            ))}
          </div> */}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start px-4 sm:px-6 lg:px-20 py-8 sm:py-12 lg:py-16 pb-20 lg:pb-36 gap-8 lg:gap-21 w-full max-w-[1440px] mx-auto min-h-[calc(100vh-96px)]">
      {/* Header Section */}
      <div className="flex flex-row justify-between items-center w-full max-w-[1280px] gap-10">
        <div className="flex flex-col gap-2 lg:gap-4">
          <h1 className="font-inter font-medium text-3xl sm:text-4xl lg:text-[68px] leading-[110%] lg:leading-[104%] text-white m-0">
            Test Token Faucet
          </h1>
          <p className="font-inter font-normal text-base lg:text-xl leading-[150%] text-white/60 max-w-[600px] m-0">
            Get test tokens for development and testing. These tokens have no real value and are only for use on the
            test network.
          </p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center p-4 sm:p-6 w-full max-w-[1280px] bg-gradient-to-r from-blue-500/10 to-purple-600/10 border border-blue-500/20 rounded-xl sm:rounded-2xl">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-inter font-medium text-base sm:text-lg text-white">Testnet Only</h3>
            <p className="font-inter text-sm sm:text-base text-white/60">
              These tokens are for testing purposes only on the testnets. Make sure you're connected to the correct
              network.
            </p>
          </div>
        </div>
      </div>

      {/* Token List */}
      <div className="flex flex-col gap-4 sm:gap-6 w-full max-w-[1280px]">
        <h2 className="font-inter font-medium text-xl sm:text-2xl text-white">Available Tokens</h2>

        {chainId === coredao_testnet.id && (
          <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-xl">
            <div className="flex-shrink-0">
              <svg
                className="w-5 h-5 text-amber-400"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-inter font-medium text-sm text-amber-400 mb-1">Core Testnet Native Token</h4>
              <p className="font-inter text-sm text-white/70 mb-2">
                Need tCORE2 tokens for gas fees? Get them from the official Core testnet faucet.
              </p>
              <a
                href="https://scan.test2.btcs.network/faucet"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-lg transition-colors duration-200"
              >
                <span className="font-inter text-sm font-medium text-amber-400">Get tCORE2 Tokens</span>
                <svg
                  className="w-4 h-4 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        )}

        {chainId === kaia_testnet.id && (
          <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-xl">
            <div className="flex-shrink-0">
              <svg
                className="w-5 h-5 text-amber-400"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-inter font-medium text-sm text-amber-400 mb-1">Kaia Testnet Native Token</h4>
              <p className="font-inter text-sm text-white/70 mb-2">
                Need tKAIA tokens for gas fees? Get them from the official Kaia testnet faucet.
              </p>
              <a
                href="https://www.kaia.io/faucet"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-lg transition-colors duration-200"
              >
                <span className="font-inter text-sm font-medium text-amber-400">Get tKAIA Tokens</span>
                <svg
                  className="w-4 h-4 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        )}

        {chainId === moonbase_alpha.id && (
          <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-xl">
            <div className="flex-shrink-0">
              <svg
                className="w-5 h-5 text-amber-400"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-inter font-medium text-sm text-amber-400 mb-1">Moonbase Alpha Native Token</h4>
              <p className="font-inter text-sm text-white/70 mb-2">
                Need DEV tokens for gas fees? Get them from the official Moonbeam faucet.
              </p>
              <a
                href="https://faucet.moonbeam.network/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-lg transition-colors duration-200"
              >
                <span className="font-inter text-sm font-medium text-amber-400">Get DEV Tokens</span>
                <svg
                  className="w-4 h-4 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        )}

        {faucetTokens.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 bg-white/5 rounded-2xl">
            <p className="font-inter text-lg text-white/40">No test tokens available</p>
            <p className="font-inter text-base text-white/30 mt-2">
              Please make sure you're connected to the test network
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {faucetTokens.map((token) => (
              <TokenRow key={token.address} token={token} />
            ))}
          </div>
        )}
      </div>

      {/* Usage Instructions */}
      <div className="flex flex-col gap-4 w-full max-w-[1280px] mt-4 sm:mt-8">
        <h2 className="font-inter font-medium text-xl sm:text-2xl text-white">How to Use</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="flex flex-col gap-3 p-4 sm:p-6 bg-white/5 rounded-xl sm:rounded-2xl">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm sm:text-base">1</span>
            </div>
            <h3 className="font-inter font-medium text-base sm:text-lg text-white">Connect Wallet</h3>
            <p className="font-inter text-xs sm:text-sm text-white/60">
              Connect your wallet to the test network to access the faucet
            </p>
          </div>

          <div className="flex flex-col gap-3 p-4 sm:p-6 bg-white/5 rounded-xl sm:rounded-2xl">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm sm:text-base">2</span>
            </div>
            <h3 className="font-inter font-medium text-base sm:text-lg text-white">Enter Amount</h3>
            <p className="font-inter text-xs sm:text-sm text-white/60">
              Specify how many tokens you want to mint (default is 100)
            </p>
          </div>

          <div className="flex flex-col gap-3 p-4 sm:p-6 bg-white/5 rounded-xl sm:rounded-2xl">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm sm:text-base">3</span>
            </div>
            <h3 className="font-inter font-medium text-base sm:text-lg text-white">Mint Tokens</h3>
            <p className="font-inter text-xs sm:text-sm text-white/60">
              Click the Mint button to receive test tokens in your wallet
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Faucet;
