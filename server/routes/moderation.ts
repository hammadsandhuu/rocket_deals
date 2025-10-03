import { protectRoute } from '@kinde-oss/kinde-node-express';
import { Express, Router } from 'express';
import { ROLES } from 'server/helpers/constants';
import authorize from 'server/middleware/authorize';
import { userMiddleware } from 'server/middleware/user-middleware';

export function registerModerationRoutes(app: Express): void {
  const router = Router();

  router.get(
    '/posts',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as string | undefined;
      const sortBy = req.query.sortBy as string | undefined;
      const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

      const { posts, total } = await app.moderationService.fetchPosts(
        page,
        limit,
        status,
        sortBy,
        sortOrder,
      );

      res.json({
        posts,
        total,
        page,
        limit,
      });
    },
  );

  router.patch(
    '/posts/:id/status',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const postId = req.params.id;
      const { status, feedback } = req.body;

      const updatedPost = await app.moderationService.updatePostStatus(
        +postId,
        status,
        feedback,
        req.user!.id,
      );

      res.json(updatedPost);
    },
  );

  // Add a new route for moderating comments
  router.patch(
    '/comments/:id/moderate',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const commentId = req.params.id;

      try {
        const updatedComment =
          await app.moderationService.moderateComment(+commentId);

        res.json(updatedComment);
      } catch (error) {
        res.status(400).json({ message: (error as Error).message });
      }
    },
  );

  app.use('/api/moderation', router);
}
