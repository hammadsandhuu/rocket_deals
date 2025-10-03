import { NextFunction, Request, Response } from 'express';
import { RoleType } from 'server/helpers/constants';

/**
 * Authorization middleware to check if the user has at least one of the permitted roles.
 * @param {RoleType[]} permittedRoles - List of roles that can access the route.
 */
export default function authorize(...permittedRoles: RoleType[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (
      !req.isLoggedIn ||
      !req.user ||
      !permittedRoles.includes(req.user.role)
    ) {
      res.status(403).json({ message: 'Forbidden' });
    } else {
      next();
    }
  };
}
