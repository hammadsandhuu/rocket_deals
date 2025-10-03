import { protectRoute } from '@kinde-oss/kinde-node-express';
import { Express, Router } from 'express';
import { ROLES } from 'server/helpers/constants';
import authorize from 'server/middleware/authorize';
import { userMiddleware } from 'server/middleware/user-middleware';

import { isOwner } from '../helpers/role-permission-helpers';

export function registerStaffRoutes(app: Express): void {
  const router = Router();

  router.get(
    '/users',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const emailQuery = (req.query.email as string) || '';

      const { users, total } = await app.staffService.getUsers(
        page,
        limit,
        emailQuery,
      );

      res.json({
        users,
        total,
        page,
        limit,
      });
    },
  );

  router.patch(
    '/users/:email/permissions',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const { email } = req.params;
      const permissions = req.body;

      if (isOwner(email)) {
        res.status(403).json({ message: 'Cannot modify owner permissions' });
      }

      const updatedPermissions = await app.staffService.updateUserPermissions(
        email,
        permissions,
      );

      if (!updatedPermissions) {
        res.status(404).json({ message: 'User not found' });
      }

      res.json({
        message: 'User permissions updated successfully',
        permissions: updatedPermissions ? updatedPermissions[0] : null,
      });
    },
  );

  // Store Requests routes
  router.get(
    '/store-requests',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      try {
        const { requests, total } =
          await app.staffService.getPendingStoreRequests(page, limit);
        res.json({ requests, total, page, limit });
      } catch (error: any) {
        console.error('Failed to fetch store requests:', error);
        res.status(500).json({ message: 'Failed to fetch store requests' });
      }
    },
  );

  router.post(
    '/store-requests/:id/approve',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const requestId = parseInt(req.params.id);
      const { slug /*, iconUrl */ } = req.body; // Add iconUrl if implementing later
      const reviewerId = req.user!.id; // Staff user performing the action

      if (isNaN(requestId)) {
        res.status(400).json({ message: 'Invalid request ID' });
        return;
      }
      if (!slug) {
        res
          .status(400)
          .json({ message: 'Store slug is required for approval' });
        return;
      }

      try {
        const newStore = await app.staffService.approveStoreRequest(
          requestId,
          reviewerId,
          { slug /*, iconUrl */ },
        );
        res.json({
          message: 'Store request approved successfully',
          store: newStore,
        });
      } catch (error: any) {
        console.error('Failed to approve store request:', error);
        // Send specific error message back if available (e.g., slug exists)
        res
          .status(
            error.message.includes('exists') ||
              error.message.includes('Invalid slug')
              ? 400
              : 500,
          )
          .json({
            message: error.message || 'Failed to approve store request',
          });
      }
    },
  );

  router.post(
    '/store-requests/:id/reject',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER, ROLES.STAFF),
    async (req, res, _next) => {
      const requestId = parseInt(req.params.id);
      const reviewerId = req.user!.id; // Staff user performing the action

      if (isNaN(requestId)) {
        res.status(400).json({ message: 'Invalid request ID' });
        return;
      }

      try {
        await app.staffService.rejectStoreRequest(requestId, reviewerId);
        res.json({ message: 'Store request rejected successfully' });
      } catch (error: any) {
        console.error('Failed to reject store request:', error);
        res.status(500).json({
          message: error.message || 'Failed to reject store request',
        });
      }
    },
  );

  app.use('/api/staff', router);
}
