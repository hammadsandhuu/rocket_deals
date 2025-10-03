import {
  GrantType,
  protectRoute,
  setupKinde,
} from '@kinde-oss/kinde-node-express';
import { init } from '@kinde/management-api-js';
import { Express } from 'express';

import { userMiddleware } from './middleware/user-middleware';

export function setupAuth(
  app: Express,
  kindleClientId: string,
  kindeIssuerBaseUrl: string,
  kindeAuthSecret: string,
  baseUrl: string,
) {
  const kindeConfig = {
    clientId: kindleClientId,
    issuerBaseUrl: kindeIssuerBaseUrl,
    siteUrl: baseUrl,
    secret: kindeAuthSecret,
    scope: 'openid profile email',
    redirectUrl: `${baseUrl}/api/auth/callback`,
    grantType: GrantType.AUTHORIZATION_CODE,
    postLogoutRedirectUrl: baseUrl,
    unAuthorisedUrl: `${baseUrl}/unauthorised`,
  };

  // Kinde Management API Init
  // Requires KINDE_DOMAIN, KINDE_MANAGEMENT_CLIENT_ID, and KINDE_MANAGEMENT_CLIENT_SECRET
  // env variables to be set
  init();

  //sets up /login, /register, and /logout
  setupKinde(kindeConfig, app);

  app.get('/api/user', protectRoute, userMiddleware, async (req, res) => {
    res.json({
      email: req.user?.email,
      givenName: req.user?.given_name,
      familyName: req.user?.family_name,
      username: req.user?.username,
      usernameChangeDate: req.user?.usernameChangeDate,
      createdAt: req.user?.createdAt,
      profilePhotoUrl: req.user?.profilePhotoUrl,
      isSuperUser: req.user?.isSuperUser,
      isModerator: req.user?.isModerator,
      isStaff: req.user?.isStaff,
      isOwner: req.user?.isOwner,
      role: req.user?.role,
    });
  });
}
