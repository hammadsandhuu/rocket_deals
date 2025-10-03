import { userPermissions, UserPreferences, users } from '@db/schema';
import { getUser } from '@kinde-oss/kinde-node-express'; // Adjust the import as needed

import { eq } from 'drizzle-orm';
import { NextFunction, Request, Response } from 'express';

import { OWNERS } from '../helpers/constants.ts';
import { getRoleFromUser } from '../helpers/role-permission-helpers.ts';
import serverCategoryService from '../lib/server-category-service.ts';
import { generateUniqueUsername } from '../lib/username.ts';

/**
 * Custom middleware that populates the user object if the user is logged in
 * if the user is not authenticated, the request.isLoggedIn will be false
 * If a user is new, it will create the user object in our database otherwise,
 * it will return back existing user
 *
 * @param {Request} req
 * @param {Response} res
 * @param {NextFunction} next
 * @returns {Promise<void>}
 */
export async function userMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // Save the original res.redirect
  const originalRedirect = res.redirect;

  // Override res.redirect so that it does not actually redirect.
  res.redirect = function (_url: string) {
    // Instead of redirecting, simply mark the request as not logged in.
    req.isLoggedIn = false;
    req.user = undefined;
    // Call next() to continue processing.
    return next();
  } as any;

  // Call Kinde’s getUser middleware.
  getUser(req, res, async (err?: any) => {
    // Restore the original res.redirect
    res.redirect = originalRedirect;

    // If there was an error or no user was set, mark as not logged in.
    if (err || !req.user) {
      req.isLoggedIn = false;
      req.user = undefined;
      return next();
    }

    // We have a user from Kinde, so mark as logged in.
    req.isLoggedIn = true;

    try {
      // Extract the Kinde ID and email from req.user.
      const kindeId = req.user.id as unknown as string;
      const email = req.user.email;

      // Look up the user record in your DB.
      const [rocketDealUser] = await req.app.db
        .select({
          id: users.id,
          kindeId: users.kindeId,
          email: users.email,
          createdAt: users.createdAt,
          username: users.username,
          usernameChangeDate: users.usernameChangeDate,
          // Additional permission columns.
          isSuperUser: userPermissions.isSuperUser,
          isModerator: userPermissions.isModerator,
          isStaff: userPermissions.isStaff,
        })
        .from(users)
        .innerJoin(userPermissions, eq(users.id, userPermissions.userId))
        .where(eq(users.kindeId, kindeId))
        .limit(1);

      if (!rocketDealUser) {
        const defaultPreferences: UserPreferences = {
          layout: 'grid',
          pagination: 'infinite',
          theme: 'system',
          emailPreferences: {
            dealAlerts: false,
            newsletter: true,
            priceDrops: false,
          },
          pinnedCategories: serverCategoryService.categories.map(
            (category) => category.slug,
          ),
        };

        // If no matching user exists in your DB, create one in a transaction.
        const newUser = await req.app.db.transaction(async (tx) => {
          const [newUser] = await tx
            .insert(users)
            .values({
              kindeId,
              email,
              preferences: defaultPreferences,
              username: generateUniqueUsername(),
            })
            .returning();
          await tx.insert(userPermissions).values({
            userId: newUser.id,
            isModerator: false,
            isSuperUser: false,
            isStaff: false,
          });
          return newUser;
        });

        // Merge the newly created user info into req.user.
        req.user = {
          ...req.user,
          createdAt: newUser.createdAt,
          username: newUser.username,
          givenName: req.user.given_name,
          familyName: req.user.familyName,
          usernameChangeDate: newUser.usernameChangeDate,
          id: newUser.id,
          kindeId: kindeId,
          isOwner: OWNERS.includes(req.user.email),
        };
        const role = getRoleFromUser(req.user);
        req.user.role = role;

        await req.app.notificationService.createNotification(
          newUser.id,
          '/account/settings',
          'Welcome to Rocket Deals, your username has been automatically generated but feel free to change it here',
        );
      } else {
        console.log(req.user.email in OWNERS);
        // Otherwise, merge the existing DB info into req.user.
        req.user = {
          ...req.user,
          username: rocketDealUser.username,
          givenName: req.user.given_name,
          familyName: req.user.familyName,
          usernameChangeDate: rocketDealUser.usernameChangeDate,
          createdAt: rocketDealUser.createdAt,
          id: rocketDealUser.id,
          kindeId: kindeId,
          isSuperUser: rocketDealUser.isSuperUser,
          isModerator: rocketDealUser.isModerator,
          isStaff: rocketDealUser.isStaff,
          isOwner: OWNERS.includes(req.user.email),
        };
        const role = getRoleFromUser(req.user);
        req.user.role = role;
      }

      return next();
    } catch (error) {
      return next(error);
    }
  });
}
