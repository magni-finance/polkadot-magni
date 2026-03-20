import { create } from 'zustand';

import { ToastProps, ToastVariant } from '../../components/Notification';

interface NotificationOptions {
  badge?: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface NotificationState {
  notifications: ToastProps[];
  addNotification: (options: NotificationOptions) => string;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],

  addNotification: (options) => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    const notification: ToastProps = {
      id,
      ...options,
      duration: options.duration ?? 10000,
    };

    set((state) => ({
      notifications: [...state.notifications, notification],
    }));

    // Auto-remove after duration if specified
    if (notification.duration && notification.duration > 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, notification.duration);
    }

    return id;
  },

  removeNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  clearAll: () => {
    set({ notifications: [] });
  },
}));

// Notification service singleton
class NotificationService {
  private static instance: NotificationService;

  private constructor() {}

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // Success notifications
  success(title: string, description?: string, badge?: string): string {
    return useNotificationStore.getState().addNotification({
      title,
      description,
      badge: badge || 'Success',
      variant: 'success',
      duration: 10000,
    });
  }

  // Error notifications
  error(title: string, description?: string, badge?: string): string {
    return useNotificationStore.getState().addNotification({
      title,
      description,
      badge: badge || 'Error',
      variant: 'error',
      duration: 0, // Errors don't auto-dismiss by default
    });
  }

  // Warning notifications
  warning(title: string, description?: string, badge?: string): string {
    return useNotificationStore.getState().addNotification({
      title,
      description,
      badge: badge || 'Warning',
      variant: 'warning',
      duration: 10000,
    });
  }

  // Info notifications
  info(title: string, description?: string, badge?: string): string {
    return useNotificationStore.getState().addNotification({
      title,
      description,
      badge: badge || 'Info',
      variant: 'info',
      duration: 10000,
    });
  }

  // Transaction notifications
  transactionSuccess(txHash: string, action: string, details?: string): string {
    return this.success(
      `${action} Successful`,
      details || `Transaction ${txHash.slice(0, 6)}...${txHash.slice(-4)} confirmed`,
      action,
    );
  }

  transactionPending(action: string, details?: string): string {
    return this.info(`${action} Pending`, details || 'Please wait for transaction confirmation...', action);
  }

  transactionError(action: string, error: string): string {
    return this.error(`${action} Failed`, error, action);
  }

  // DeFi-specific notifications
  deposit(amount: string, token: string, received?: string): string {
    return this.success(`${amount} ${token} Deposited`, received ? `You received ${received}` : undefined, 'Deposit');
  }

  withdraw(amount: string, token: string): string {
    return this.success(`${amount} ${token} Withdrawn`, undefined, 'Withdraw');
  }

  borrow(amount: string, token: string): string {
    return this.success(`${amount} ${token} Borrowed`, 'Check your account for updated balances', 'Borrow');
  }

  repay(amount: string, token: string): string {
    return this.success(`${amount} ${token} Repaid`, 'Your debt has been reduced', 'Repay');
  }

  // Custom notification
  custom(options: NotificationOptions): string {
    return useNotificationStore.getState().addNotification(options);
  }

  // Remove a notification
  remove(id: string): void {
    useNotificationStore.getState().removeNotification(id);
  }

  // Clear all notifications
  clearAll(): void {
    useNotificationStore.getState().clearAll();
  }
}

export const notificationService = NotificationService.getInstance();
