import { useNotifications } from '@/services/notification/useNotifications';

import React from 'react';

import { Toast, ToastProps } from './Toast';

export const ToastContainer: React.FC = () => {
  const { notifications, removeNotification } = useNotifications();

  return (
    <div
      className="pointer-events-none fixed bottom-0 right-0 z-50 flex flex-col gap-2.5 p-4"
      aria-live="polite"
      aria-atomic="true"
    >
      {notifications.map((notification) => (
        <div key={notification.id} className="pointer-events-auto">
          <Toast {...notification} onClose={removeNotification} />
        </div>
      ))}
    </div>
  );
};
