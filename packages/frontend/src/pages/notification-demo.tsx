import React from 'react';

import { useNotifications } from '../services/notification';

const NotificationDemo: React.FC = () => {
  const { notify, notifications, clearAll } = useNotifications();

  return (
    <div className="container mx-auto p-8">
      <h1 className="mb-8 text-3xl font-bold text-white">Notification System Demo</h1>

      <div className="mb-8">
        <h2 className="mb-4 text-xl font-semibold text-white">Active Notifications: {notifications.length}</h2>
        {notifications.length > 0 && (
          <button onClick={clearAll} className="mb-4 rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">
            Clear All
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">Transaction Notifications</h3>
          <div className="space-y-2">
            <button
              onClick={() => notify.deposit('0.0005 BTC', 'BTC', '123,456.78 LP')}
              className="w-full rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              Deposit Success
            </button>
            <button
              onClick={() => notify.withdraw('1000 USDC', 'USDC')}
              className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Withdraw Success
            </button>
            <button
              onClick={() => notify.borrow('500 DAI', 'DAI')}
              className="w-full rounded bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
            >
              Borrow Success
            </button>
            <button
              onClick={() => notify.repay('250 DAI', 'DAI')}
              className="w-full rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
            >
              Repay Success
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">General Notifications</h3>
          <div className="space-y-2">
            <button
              onClick={() => notify.success('Operation Successful', 'Your action has been completed successfully.')}
              className="w-full rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              Success Toast
            </button>
            <button
              onClick={() => notify.error('Operation Failed', 'Something went wrong. Please try again.')}
              className="w-full rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Error Toast
            </button>
            <button
              onClick={() => notify.warning('Warning', 'Please check your input values.')}
              className="w-full rounded bg-yellow-600 px-4 py-2 text-white hover:bg-yellow-700"
            >
              Warning Toast
            </button>
            <button
              onClick={() => notify.info('Information', 'Here is some useful information.')}
              className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Info Toast
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">Transaction States</h3>
          <div className="space-y-2">
            <button
              onClick={() => notify.transactionPending('Deposit', 'Waiting for wallet confirmation...')}
              className="w-full rounded bg-yellow-600 px-4 py-2 text-white hover:bg-yellow-700"
            >
              Transaction Pending
            </button>
            <button
              onClick={() =>
                notify.transactionSuccess(
                  '0x1234567890abcdef1234567890abcdef12345678',
                  'Deposit',
                  '0.5 ETH deposited successfully',
                )
              }
              className="w-full rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              Transaction Success
            </button>
            <button
              onClick={() => notify.transactionError('Deposit', 'Insufficient balance in wallet')}
              className="w-full rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Transaction Error
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">Custom Notifications</h3>
          <div className="space-y-2">
            <button
              onClick={() =>
                notify.custom({
                  title: 'Custom Notification',
                  description: 'This is a custom notification with a custom badge',
                  badge: 'Custom',
                  variant: 'info',
                  duration: 10000,
                })
              }
              className="w-full rounded bg-gray-600 px-4 py-2 text-white hover:bg-gray-700"
            >
              Custom Toast (10s)
            </button>
            <button
              onClick={() =>
                notify.custom({
                  title: 'Persistent Notification',
                  description: 'This notification will not auto-dismiss',
                  badge: 'Important',
                  variant: 'warning',
                  duration: 0,
                })
              }
              className="w-full rounded bg-orange-600 px-4 py-2 text-white hover:bg-orange-700"
            >
              Persistent Toast
            </button>
            <button
              onClick={() =>
                notify.custom({
                  title: 'Strategy Active',
                  description: 'Your yield strategy is now active and earning rewards',
                  badge: 'Strategy',
                  variant: 'success',
                })
              }
              className="w-full rounded bg-teal-600 px-4 py-2 text-white hover:bg-teal-700"
            >
              Strategy Notification
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">Multiple Notifications</h3>
          <div className="space-y-2">
            <button
              onClick={() => {
                notify.info('Step 1', 'Initializing transaction...');
                setTimeout(() => notify.info('Step 2', 'Waiting for confirmation...'), 1000);
                setTimeout(() => notify.success('Step 3', 'Transaction complete!'), 2000);
              }}
              className="w-full rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
            >
              Multi-Step Process
            </button>
            <button
              onClick={() => {
                for (let i = 1; i <= 5; i++) {
                  setTimeout(() => notify.info(`Notification ${i}`, `This is notification number ${i}`), i * 500);
                }
              }}
              className="w-full rounded bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
            >
              Stacked Notifications
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationDemo;
