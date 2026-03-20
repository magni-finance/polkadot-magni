import { useNotificationStore } from './notificationService';
import { notificationService } from './notificationService';

export const useNotifications = () => {
  const notifications = useNotificationStore((state) => state.notifications);
  const removeNotification = useNotificationStore((state) => state.removeNotification);
  const clearAll = useNotificationStore((state) => state.clearAll);

  return {
    notifications,
    removeNotification,
    clearAll,
    notify: notificationService,
  };
};
