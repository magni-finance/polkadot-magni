import { maxUint256, zeroAddress } from 'viem';
import { localhost } from 'viem/chains';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { switchChain } from 'wagmi/actions';

import { useQueryClient } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { zip } from 'lodash';
import { useState } from 'react';

import {
  useApproveSendTransaction,
  useBorrowSendTransaction,
  useCauldronListData,
  useCreateAccountSendTransaction,
  useDepositSendTransaction,
  useLendingAccount,
  useMintSendTransaction,
  useRepaySendTransaction,
  useTokenAmountInput,
  useTokenBalance,
  useTokenBalances,
} from '../hooks';
import { toBigInt } from '../lib/convert';
import { useContractList } from '../providers/ContractProvider';
import { useNotifications } from '../services/notification';
import { config } from '../wagmi';

function Wallet() {
  const queryClient = useQueryClient();
  const account = useAccount();
  const { connectors, connectAsync, status, error: connectError } = useConnect();
  const { disconnectAsync } = useDisconnect();
  const { notify } = useNotifications();

  const { tokenList, chainId } = useContractList();

  const lendingAccount = useLendingAccount();
  const createAccountSendTransaction = useCreateAccountSendTransaction();

  const accountBalances = useTokenBalances(account.address);
  const lendingAccountBalances = useTokenBalances(lendingAccount.address);

  const isChainIdMatch = !account.isConnected || account.chainId === chainId;

  account.connector?.emitter?.on('change', () => {
    queryClient.refetchQueries(); // we don't await here due to don't care about the result
    createAccountSendTransaction.reset();
  });

  const handleCreateAccount = async () => {
    try {
      notify.transactionPending('Create Account', 'Creating your lending account...');
      await createAccountSendTransaction.sendTransaction();
      notify.success('Account Created', 'Your lending account has been created successfully', 'Account');
    } catch (error: any) {
      notify.transactionError('Create Account', error?.message || 'Failed to create lending account');
    }
  };

  return (
    <div className="space-y-12">
      {/* Wallet Connection Card */}
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
        <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-cyan-500 bg-clip-text text-transparent">
          Wallet
        </h2>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-900/50 rounded-lg p-3">
              <p className="text-gray-400 text-sm mb-1">Status</p>
              <p className={`font-semibold ${account.status === 'connected' ? 'text-green-400' : 'text-yellow-400'}`}>
                {account.status === 'connected' ? '🟢 Connected' : '🔴 Disconnected'}
              </p>
            </div>

            {account.addresses && account.addresses.length > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-3">
                <p className="text-gray-400 text-sm mb-1">Address</p>
                <p className="text-white font-mono text-xs truncate">{account.addresses[0]}</p>
              </div>
            )}

            {account.chainId && (
              <div className="bg-gray-900/50 rounded-lg p-3">
                <p className="text-gray-400 text-sm mb-1">Chain ID</p>
                <p className="text-white font-semibold">{account.chainId}</p>
              </div>
            )}
          </div>

          {/* Chain Switch Button */}
          {!config.chains.find((c) => c.id === account.chainId) && account.isConnected && (
            <div className="mt-4">
              <button
                type="button"
                className={`px-6 py-3 font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 ${
                  isChainIdMatch
                    ? 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500'
                    : 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500 animate-pulse'
                }`}
                onClick={() =>
                  switchChain(config, { chainId: localhost.id as any }).then(() => {
                    queryClient.refetchQueries();
                    createAccountSendTransaction.reset();
                  })
                }
              >
                ⚠️ Switch to Localhost
              </button>
            </div>
          )}

          {/* Disconnect Button */}
          {account.status === 'connected' && (
            <button
              type="button"
              className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
              onClick={() =>
                disconnectAsync().then(() => {
                  queryClient.refetchQueries();
                  createAccountSendTransaction.reset();
                })
              }
            >
              Disconnect Wallet
            </button>
          )}

          {/* Connect Options */}
          {account.status !== 'connected' && (
            <div className="bg-gray-900/50 rounded-xl p-4">
              <h3 className="text-xl font-semibold mb-3 text-blue-400">Connect Wallet</h3>
              <div className="flex flex-wrap gap-3">
                {connectors.map((connector) => (
                  <button
                    key={connector.uid}
                    onClick={() =>
                      connectAsync({ connector }).then(() => {
                        queryClient.refetchQueries();
                        createAccountSendTransaction.reset();
                      })
                    }
                    type="button"
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {connector.name}
                  </button>
                ))}
              </div>
              {status !== 'idle' && <p className="mt-3 text-sm text-gray-400">Connection status: {status}</p>}
              {connectError && <p className="mt-2 text-sm text-red-400">{connectError.message}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Lending Account Card */}
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
        <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
          Lending Account
        </h2>

        <div className="space-y-4">
          {lendingAccount.error && (
            <div className="bg-red-900/20 border border-red-600 rounded-lg p-4">
              <p className="text-red-400 font-semibold">Error</p>
              <p className="text-red-300 text-sm mt-1">{lendingAccount.error.message}</p>
            </div>
          )}

          {lendingAccount.isSuccess && lendingAccount.address !== zeroAddress && (
            <div className="bg-green-900/20 border border-green-600 rounded-lg p-4">
              <p className="text-green-400 font-semibold mb-2">Account Active</p>
              <p className="text-gray-300 font-mono text-sm break-all">{lendingAccount.address}</p>
            </div>
          )}

          {createAccountSendTransaction.error && (
            <div className="bg-red-900/20 border border-red-600 rounded-lg p-4">
              <p className="text-red-400 font-semibold">Transaction Error</p>
              <p className="text-red-300 text-sm mt-1">{createAccountSendTransaction.error.message}</p>
            </div>
          )}

          {createAccountSendTransaction.hash && (
            <div className="bg-blue-900/20 border border-blue-600 rounded-lg p-4">
              <p className="text-blue-400 font-semibold mb-2">Transaction Hash</p>
              <p className="text-gray-300 font-mono text-sm break-all">{createAccountSendTransaction.hash}</p>
              <span
                className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
                  createAccountSendTransaction.status === 'success'
                    ? 'bg-green-600 text-white'
                    : 'bg-yellow-600 text-white'
                }`}
              >
                {createAccountSendTransaction.status}
              </span>
            </div>
          )}

          {lendingAccount.address === zeroAddress && (
            <button
              disabled={createAccountSendTransaction.status !== 'idle'}
              onClick={handleCreateAccount}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🚀 Create Lending Account
            </button>
          )}
        </div>
      </div>

      {/* Token Balance Table */}
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
            Token Balances
          </h2>
        </div>

        {tokenList.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-900/50 border-b border-gray-700">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"
                  >
                    Token
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"
                  >
                    Wallet Balance
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider"
                  >
                    Lending Account
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {zip(tokenList, accountBalances.balances ?? [], lendingAccountBalances.balances ?? []).map(
                  ([token, accountBalance, lendingAccountBalance], index) => {
                    const mocked = 'mocked' in token! ? token.mocked : false;

                    const mint = useMintSendTransaction(mocked ? token!.address : zeroAddress, 0n, [
                      accountBalances.queryKey,
                    ]);

                    // Token symbol icons/colors
                    const tokenColors: Record<string, string> = {
                      WETH: 'from-blue-400 to-purple-500',
                      DAI: 'from-yellow-400 to-orange-500',
                      USDC: 'from-blue-500 to-cyan-500',
                      BTC: 'from-orange-400 to-yellow-500',
                      LBTC: 'from-orange-500 to-red-500',
                      wstETH: 'from-purple-400 to-blue-500',
                      mBTC: 'from-yellow-500 to-orange-600',
                      yfMockBTC: 'from-gray-400 to-gray-600',
                      yfMockWETH: 'from-gray-400 to-gray-600',
                    };

                    const gradientClass = tokenColors[token!.symbol] || 'from-gray-400 to-gray-600';

                    return (
                      <tr key={token!.address} className="hover:bg-gray-700/30 transition-colors duration-150">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${gradientClass} mr-3`} />
                            <div>
                              <div className="text-sm font-semibold text-white">{token!.symbol}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-white font-mono">
                            {accountBalance?.result?.toFormat(2) || '0.00'}
                          </div>
                          {accountBalance?.result?.gt(0) && (
                            <div className="text-xs text-gray-500">
                              ≈ ${(accountBalance.result.toNumber() * 1).toFixed(2)}
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-white font-mono">
                            {lendingAccountBalance?.result?.toFormat(2) || '0.00'}
                          </div>
                          {lendingAccountBalance?.result?.gt(0) && (
                            <div className="text-xs text-gray-500">
                              ≈ ${(lendingAccountBalance.result.toNumber() * 1).toFixed(2)}
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            {mocked && (
                              <button
                                type="button"
                                className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                                onClick={mint.sendTransaction}
                              >
                                🚰 Faucet
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  },
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-gray-400 text-lg">No tokens available</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TestCauldronPage() {
  const { chainName } = useContractList();
  const cauldronListData = useCauldronListData();
  const { notify } = useNotifications();

  const [openedCauldronMap, setOpenedCauldronMap] = useState<Record<string, boolean>>({});

  const toggleOpenedCauldron = (cauldron: string) => {
    setOpenedCauldronMap((prev) => ({
      ...prev,
      [cauldron]: !prev[cauldron],
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
      <Wallet />

      <div className="container mx-auto px-6 py-12">
        {/* Page Header */}
        <div className="mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
            Test Cauldrons
          </h1>
          <p className="text-gray-400 text-lg">
            Network: <span className="text-white font-semibold">{chainName}</span>
          </p>
        </div>

        {/* Cauldron List */}
        <div className="space-y-6">
          {cauldronListData.map(({ data, cauldronAddress, name, queryKeys }) => {
            const userCollateralBalance = useTokenBalance(data?.collateral ?? zeroAddress);
            const userMBTCBalance = useTokenBalance(data?.mToken ?? zeroAddress);
            const lendingAccount = useLendingAccount();
            const isExpanded = openedCauldronMap[cauldronAddress];

            // User inputs
            const depositAmountInput = useTokenAmountInput(
              data?.collateralTokenData?.decimals ?? 0,
              userCollateralBalance.balance ?? new BigNumber(0),
            );

            const borrowAmountInput = useTokenAmountInput(
              data?.mTokenData?.decimals ?? 0,
              userCollateralBalance.balance ?? new BigNumber(0),
            );

            const repayAmountInput = useTokenAmountInput(
              data?.collateralTokenData?.decimals ?? 0,
              userCollateralBalance.balance ?? new BigNumber(0),
            );

            // Approval transactions
            const approveCollateralToLendingAccount = useApproveSendTransaction(
              data?.collateral ?? zeroAddress,
              lendingAccount.address ?? zeroAddress,
              maxUint256,
            );

            const approveMBTCToCauldron = useApproveSendTransaction(
              data?.mToken ?? zeroAddress,
              cauldronAddress,
              maxUint256,
            );

            // Transaction handlers
            const deposit = useDepositSendTransaction(
              data?.adapter ?? zeroAddress,
              data?.collateralTokenData?.address ?? zeroAddress,
              depositAmountInput.BI,
              [userCollateralBalance.queryKey, ...(queryKeys ?? [])],
              depositAmountInput.reset,
            );

            const borrow = useBorrowSendTransaction(
              cauldronAddress,
              borrowAmountInput.BI,
              [userMBTCBalance.queryKey, ...(queryKeys ?? [])],
              borrowAmountInput.reset,
            );

            const repay = useRepaySendTransaction(
              cauldronAddress,
              repayAmountInput.BI,
              data?.userBorrowPart && data?.mTokenData?.decimals
                ? toBigInt(data.userBorrowPart!, data.mTokenData.decimals)
                : undefined,
              data.totalBorrow,
              8,
              [userMBTCBalance.queryKey, ...(queryKeys ?? [])],
              repayAmountInput.reset,
            );

            return (
              <div
                key={cauldronAddress}
                className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden transition-all duration-300 hover:border-gray-600"
              >
                {/* Cauldron Header */}
                <div
                  className="p-6 cursor-pointer hover:bg-gray-700/30 transition-colors duration-200"
                  onClick={() => toggleOpenedCauldron(cauldronAddress)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        className="text-2xl transition-transform duration-200"
                        style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0)' }}
                      >
                        ▶
                      </span>
                      <h2 className="text-2xl font-semibold">{name}</h2>
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="mt-6 grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-gray-400 text-sm mb-1">Opening Fee</p>
                      <p className="text-xl font-semibold text-blue-400">
                        {data?.BORROW_OPENING_FEE?.multipliedBy(100)?.toString() ?? 'N/A'}%
                      </p>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-gray-400 text-sm mb-1">Collat Ratio</p>
                      <p className="text-xl font-semibold text-green-400">
                        {data?.COLLATERIZATION_RATE?.multipliedBy(100)?.toString() ?? 'N/A'}%
                      </p>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-gray-400 text-sm mb-1">APY</p>
                      <p className="text-xl font-semibold text-purple-400">
                        {data?.accrueInfo?.apy?.multipliedBy(100).toFixed(2) ?? 'N/A'}%
                      </p>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-gray-400 text-sm mb-1">Total Collateral</p>
                      <p className="text-xl font-semibold text-orange-400">
                        {data?.adapter__totals?.base?.toFormat(0) ?? 'N/A'} {data?.collateralTokenData?.symbol}
                      </p>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-gray-400 text-sm mb-1">Total Borrowed</p>
                      <p className="text-xl font-semibold text-red-400">
                        {data?.totalBorrow?.elastic.toFormat(0) ?? 'N/A'} {data?.mTokenData?.symbol}
                      </p>
                    </div>
                  </div>

                  {/* User Stats */}
                  <div className="mt-4 flex flex-wrap gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">My Balance:</span>
                      <span className="font-semibold">
                        {userCollateralBalance.balance?.toFormat(2)} {data?.collateralTokenData?.symbol}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">My Deposit:</span>
                      <span className="font-semibold text-green-400">
                        {data?.adapter__userShares?.toFormat(2)} {data?.collateralTokenData?.symbol}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">My Borrow:</span>
                      <span className="font-semibold text-orange-400">
                        {data?.userBorrowPart?.toFormat(2)} {data?.mTokenData?.symbol}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && data && (
                  <div className="border-t border-gray-700 p-6 space-y-6 bg-gray-900/30">
                    {/* Deposit Section */}
                    <div className="bg-gray-800/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold mb-4 text-blue-400">Deposit Collateral</h3>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex-1 flex items-center gap-3">
                          <input
                            className="flex-1 px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400 transition-colors"
                            type="text"
                            placeholder="Enter amount"
                            value={depositAmountInput.raw}
                            onChange={depositAmountInput.onChange}
                          />
                          <span className="text-gray-400 font-medium">{data?.collateralTokenData?.symbol}</span>
                        </div>

                        <div className="flex gap-3">
                          {approveCollateralToLendingAccount.shouldApprove && (
                            <button
                              type="button"
                              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500"
                              onClick={approveCollateralToLendingAccount.sendTransaction}
                            >
                              Approve
                            </button>
                          )}
                          {approveCollateralToLendingAccount.canNext && (
                            <button
                              type="button"
                              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              onClick={deposit.sendTransaction}
                            >
                              Deposit
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Borrow Section */}
                    <div className="bg-gray-800/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold mb-4 text-green-400">Borrow mBTC</h3>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex-1 flex items-center gap-3">
                          <input
                            className="flex-1 px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400 transition-colors"
                            type="text"
                            placeholder="Enter amount"
                            value={borrowAmountInput.raw}
                            onChange={borrowAmountInput.onChange}
                          />
                          <span className="text-gray-400 font-medium">{data?.mTokenData?.symbol}</span>
                        </div>

                        <button
                          type="button"
                          className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                          onClick={borrow.sendTransaction}
                        >
                          Borrow
                        </button>
                      </div>
                    </div>

                    {/* Repay Section */}
                    <div className="bg-gray-800/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold mb-4 text-purple-400">Repay mBTC</h3>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex-1 flex items-center gap-3">
                          <input
                            className="flex-1 px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-400 transition-colors"
                            type="text"
                            placeholder="Enter amount"
                            value={repayAmountInput.raw}
                            onChange={repayAmountInput.onChange}
                          />
                          <span className="text-gray-400 font-medium">{data?.mTokenData?.symbol}</span>
                        </div>

                        <div className="flex gap-3">
                          {approveMBTCToCauldron.shouldApprove && (
                            <button
                              type="button"
                              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500"
                              onClick={approveMBTCToCauldron.sendTransaction}
                            >
                              Approve
                            </button>
                          )}
                          {approveMBTCToCauldron.canNext && (
                            <button
                              type="button"
                              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                              onClick={repay.sendTransaction}
                            >
                              Repay
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {cauldronListData.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-400 text-xl">No cauldrons available on this network.</p>
          </div>
        )}
      </div>
    </div>
  );
}
