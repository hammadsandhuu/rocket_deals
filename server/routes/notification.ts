import { protectRoute } from '@kinde-oss/kinde-node-express';
import { Router, type Express } from 'express';
import { userMiddleware } from 'server/middleware/user-middleware';

export function registerNotificationRoutes(app: Express): void {
  const router = Router();

  router.get('/', protectRoute, userMiddleware, async (req, res, _next) => {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const offset = (page - 1) * limit;
    const unreadOnly = req.query.unread === 'true';

    const notifications =
      await req.app.notificationService.getUserNotifications(
        userId,
        limit,
        offset,
        unreadOnly,
      );

    // Get total count for pagination
    const totalCount = await req.app.notificationService.getTotalCount(
      userId,
      unreadOnly,
    );

    res.json({
      notifications,
      page,
      limit,
      total: totalCount,
    });
  });

  router.post(
    '/mark-all-seen',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const userId = req.user!.id;
      await req.app.notificationService.markAllNotificationsAsSeen(userId);
      res.json({ message: 'Marked all notifications as seen' });
    },
  );

  router.patch(
    '/:id/seen',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const notificationId = parseInt(req.params.id, 10);
      if (isNaN(notificationId)) {
        res.status(400).json({ message: 'Invalid notification id' });
      }
      await req.app.notificationService.markNotificationSeen(notificationId);
      res.json({ message: 'Notification marked as seen' });
    },
  );

  app.use('/api/notifications', router);
}
