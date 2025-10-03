import { NextFunction, Request, Response } from 'express';
import { nanoid } from 'nanoid';

export async function loggingMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    req.logger = req.app.globalLogger.child(nanoid());
    next();
  } catch (error) {
    next(error);
  }
}
