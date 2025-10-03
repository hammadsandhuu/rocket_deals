import { useQuery } from '@tanstack/react-query';

export type Notification = {
  id: number;
  url: string;
  message: string;
  seen: boolean;
  createdAt: string; // API returns a string; convert to Date when needed.
};

export interface NotificationResponse {
  notifications: Notification[];
  page: number;
  limit: number;
  total: number;
}

interface UseNotificationsOptions {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  refetchInterval?: number | false;
}

export const useNotifications = ({
  page = 1,
  limit = 10,
  unreadOnly = false,
  refetchInterval,
}: UseNotificationsOptions = {}) => {
  return useQuery<NotificationResponse>({
    queryKey: ['notifications', { page, limit, unreadOnly }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        unread: unreadOnly.toString(),
      });

      const response = await fetch(`/api/notifications?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }

      const data = await response.json();

      // Ensure the response has the expected structure
      return {
        notifications: data.notifications || [],
        page: data.page || 1,
        limit: data.limit || 10,
        total: data.total || 0,
      };
    },
    refetchInterval: refetchInterval,
  });
};
