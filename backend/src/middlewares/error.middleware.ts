import { Request, Response, NextFunction } from 'express';
import { AppResponse } from '../utils/response';

export interface CustomError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
}

export function errorMiddleware(
  err: CustomError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): Response {
  console.error('[Erreur non gérée]', {
    path: req.originalUrl,
    method: req.method,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Une erreur interne est survenue sur le serveur.';
  const code = err.code || 'INTERNAL_SERVER_ERROR';

  return AppResponse.error(res, message, statusCode, code, err.details);
}

export const errorHandler = errorMiddleware;
