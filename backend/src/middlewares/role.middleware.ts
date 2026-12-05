import { Request, Response, NextFunction } from 'express';
import { RoleCode } from '../types/api.types';
import { AppResponse } from '../utils/response';

export function requireRole(...allowedRoles: RoleCode[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      AppResponse.error(res, 'Authentification requise.', 401, 'UNAUTHORIZED');
      return;
    }

    const userRoles = req.user.roles || [];

    // Le SUPER_ADMIN a tous les droits
    if (userRoles.includes('SUPER_ADMIN')) {
      return next();
    }

    const hasPermission = allowedRoles.some(role => userRoles.includes(role));
    if (!hasPermission) {
      AppResponse.error(
        res,
        'Permissions insuffisantes pour effectuer cette action.',
        403,
        'FORBIDDEN',
        { requiredRoles: allowedRoles, currentRoles: userRoles }
      );
      return;
    }

    next();
  };
}

export const requireRoles = requireRole;
