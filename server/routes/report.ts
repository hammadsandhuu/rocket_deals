import { protectRoute } from '@kinde-oss/kinde-node-express';
import { Express, Router } from 'express';
import { ROLES } from 'server/helpers/constants';
import authorize from 'server/middleware/authorize';
import { userMiddleware } from 'server/middleware/user-middleware';

export function registerReportRoutes(app: Express): void {
  const router = Router();

  // Report a post
  router.post(
    '/post/:id',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const { status, message } = await app.reportService.reportPost(
        req.user!.id,
        parseInt(req.params.id, 10),
        req.body.reason as string,
      );
      res.status(status).json({ message });
    },
  );

  // Report a comment
  router.post(
    '/comment/:id',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const { status, message } = await app.reportService.reportComment(
        req.user!.id,
        parseInt(req.params.id, 10),
        req.body.reason as string,
      );
      res.status(status).json({ message });
    },
  );

  // Get reported posts
  router.get(
    '/posts',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await app.reportService.getReportedPosts(page, limit);
      res.status(result.status).json(result);
    },
  );

  // Get reported posts
  router.get(
    '/comments',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await app.reportService.getReportedComments(page, limit);
      res.status(result.status).json(result);
    },
  );

  // Delete a post report
  router.delete(
    '/post/:id',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const { status, message } = await app.reportService.deleteReport(
        parseInt(req.params.id, 10),
        'post',
      );
      res.status(status).json({ message });
    },
  );

  // Delete a comment report
  router.delete(
    '/comment/:id',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const { status, message } = await app.reportService.deleteReport(
        parseInt(req.params.id, 10),
        'comment',
      );
      res.status(status).json({ message });
    },
  );

  app.use('/api/reports', router);
}
