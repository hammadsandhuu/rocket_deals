import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/use-auth';
import { Notification, useNotifications } from '@/lib/fetch-notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { useState } from 'react';

export const NotificationMenu = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const limit = 5; // Show a maximum of 5 notifications in the dropdown
  const [hoveredNotificationId, setHoveredNotificationId] = useState<
    number | null
  >(null);

  // Fetch all notifications
  const {
    data: notificationsData,
    isLoading: notificationsLoading,
    error: notificationsError,
  } = useNotifications({
    page: 1,
    limit,
    unreadOnly: false, // Show both read and unread notifications
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Mutation for marking notifications as seen
  const markAsSeenMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      const res = await fetch(`/api/notifications/${notificationId}/seen`, {
        method: 'PATCH',
      });
      if (!res.ok) {
        throw new Error('Failed to mark notification as seen');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Handler for when a notification is clicked.
  const handleNotificationClick = (notification: Notification) => {
    if (!notification.seen) {
      markAsSeenMutation.mutate(notification.id);
    }
    window.location.href = notification.url;
  };

  // Handler for when a notification is hovered over
  const handleNotificationHover = (notification: Notification) => {
    if (!notification.seen && notification.id !== hoveredNotificationId) {
      setHoveredNotificationId(notification.id);
      markAsSeenMutation.mutate(notification.id);
    }
  };

  // Now, conditionally render based on the user state.
  if (!user) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative h-9 w-9">
            <Inbox className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 p-2">
          <div className="px-4 py-2 text-sm text-gray-500">
            Sign in to get notifications
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const notifications: Notification[] = notificationsData?.notifications || [];
  // Calculate unread count from the notifications data
  const unreadCount = notifications.filter(
    (notification) => !notification.seen,
  ).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9">
          <Inbox className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white w-5 h-5">
              {unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-2">
        <DropdownMenuLabel className="text-sm font-medium flex justify-between items-center">
          <span>Notifications</span>
          <a
            href="/notifications"
            className="text-xs text-gray-600 hover:text-gray-800 underline"
          >
            View All Notifications
          </a>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notificationsLoading ? (
          <div className="px-4 py-2 text-sm text-gray-500">Loading...</div>
        ) : notificationsError ? (
          <div className="px-4 py-2 text-sm text-gray-500">
            Error loading notifications
          </div>
        ) : notifications.length > 0 ? (
          <>
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={`flex flex-col items-start p-2 rounded-md transition-colors duration-150 ${
                  !notification.seen ? 'bg-muted border-l-2 border-accent' : ''
                }`}
                onClick={() => handleNotificationClick(notification)}
                onMouseEnter={() => handleNotificationHover(notification)}
              >
                <a
                  href={notification.url}
                  className={`text-sm hover:underline ${
                    !notification.seen ? 'font-bold' : 'font-medium'
                  }`}
                  onClick={(e) => e.preventDefault()}
                >
                  {notification.message}
                </a>
                <div className="w-full mt-1 flex justify-between text-xs text-muted-foreground">
                  <span>
                    {new Date(notification.createdAt).toLocaleString()}
                  </span>
                  <span>{notification.seen ? 'Seen' : 'New'}</span>
                </div>
              </DropdownMenuItem>
            ))}
          </>
        ) : (
          <div className="px-4 py-2 text-sm text-gray-500">
            No notifications
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
