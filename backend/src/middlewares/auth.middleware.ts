import { Request, Response, NextFunction } from 'express';
import { JwtUtils } from '../utils/jwt';
import { AppResponse } from '../utils/response';

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    AppResponse.error(res, 'Authentification requise. Jeton non fourni.', 401, 'UNAUTHORIZED');
    return;
  }

  const token = authHeader.substring(7);
  try {
    const payload = JwtUtils.verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      AppResponse.error(res, 'Le jeton de session a expiré. Veuillez vous reconnecter ou rafraîchir le jeton.', 401, 'TOKEN_EXPIRED');
      return;
    }
    AppResponse.error(res, 'Jeton invalide.', 401, 'INVALID_TOKEN');
    return;
  }
}

export function optionalAuthenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const payload = JwtUtils.verifyAccessToken(token);
      req.user = payload;
    } catch {
      // Ignoré pour l'authentification optionnelle
    }
  }
  next();
}
