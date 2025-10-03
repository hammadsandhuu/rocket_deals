import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useNotifications } from '@/lib/fetch-notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle, ExternalLink, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface Notification {
  id: number;
  message: string;
  createdAt: string;
  seen: boolean;
  url: string;
}

const NOTIFICATIONS_PER_PAGE = 10;

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [showUnreadOnly, setShowUnreadOnly] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: notificationsData,
    isLoading,
    error,
  } = useNotifications({
    page: currentPage,
    limit: NOTIFICATIONS_PER_PAGE,
    unreadOnly: showUnreadOnly,
  });

  const paginatedNotifications: Notification[] =
    notificationsData?.notifications || [];
  const totalPages = Math.ceil(
    (notificationsData?.total || 0) / NOTIFICATIONS_PER_PAGE,
  );

  // Format date for better readability
  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Mark a single notification as seen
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
      // Invalidate to refresh the notifications and count
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleMarkAsRead = (id: number) => {
    markAsSeenMutation.mutate(id);
  };

  // Mark all notifications as read
  const markAllAsSeenMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/mark-all-seen', {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error('Failed to mark all notifications as seen');
      }
      return res.json();
    },
    onSuccess: () => {
      // Invalidate to refresh the notifications and count
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleMarkAllAsRead = () => {
    markAllAsSeenMutation.mutate();
  };

  // Handle filter change
  const handleFilterChange = (checked: boolean) => {
    setShowUnreadOnly(checked);
    setCurrentPage(1); // Reset to first page when changing filters
  };

  return (
    <div className="container max-w-7xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6" />
          <h1 className="text-3xl font-bold">Notifications</h1>
        </div>
        <Button onClick={handleMarkAllAsRead} className="gap-2">
          <CheckCircle className="h-4 w-4" />
          Mark All as Read
        </Button>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Your Notifications</h2>
          <div className="flex items-center gap-2">
            <Checkbox
              id="unread-only"
              checked={showUnreadOnly}
              onCheckedChange={handleFilterChange}
            />
            <label htmlFor="unread-only" className="text-sm cursor-pointer">
              Show unread only
            </label>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-border" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">
            Error loading notifications. Please try again.
          </div>
        ) : paginatedNotifications.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedNotifications.map((notification) => (
                <TableRow
                  key={notification.id}
                  className={notification.seen ? '' : 'bg-muted/20'}
                >
                  <TableCell>
                    <div className="flex justify-center">
                      {notification.seen ? (
                        <CheckCircle className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <div className="h-3 w-3 rounded-full bg-blue-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{notification.message}</TableCell>
                  <TableCell>{formatDate(notification.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1"
                        onClick={() => {
                          if (!notification.seen) {
                            handleMarkAsRead(notification.id);
                          }
                          window.location.href = notification.url;
                        }}
                      >
                        <ExternalLink className="h-4 w-4" />
                        View
                      </Button>
                      {!notification.seen && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleMarkAsRead(notification.id)}
                          disabled={markAsSeenMutation.isPending}
                        >
                          {markAsSeenMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : null}
                          Mark as Read
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            No notifications found.
          </div>
        )}

        {totalPages > 1 && (
          <Pagination className="mt-6">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  className={
                    currentPage === 1
                      ? 'pointer-events-none opacity-50'
                      : 'cursor-pointer'
                  }
                />
              </PaginationItem>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNumber = i + 1;
                // Show first page, last page, and pages around current page
                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  (pageNumber >= currentPage - 1 &&
                    pageNumber <= currentPage + 1)
                ) {
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink
                        isActive={currentPage === pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  );
                }
                // Show ellipsis for skipped pages
                if (
                  (pageNumber === 2 && currentPage > 3) ||
                  (pageNumber === totalPages - 1 &&
                    currentPage < totalPages - 2)
                ) {
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  );
                }
                return null;
              })}

              <PaginationItem>
                <PaginationNext
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  className={
                    currentPage === totalPages
                      ? 'pointer-events-none opacity-50'
                      : 'cursor-pointer'
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </Card>
    </div>
  );
}
