import ResponseHandler from '../utils/responseHandler.js';
import { ACCOUNT_STATUS } from '../utils/enums.js';

/**
 * Middleware global pour contrôler l'accès en fonction de accountStatus.
 * - INACTIVE  : email/OTP non vérifié -> accès interdit aux routes protégées
 * - SUSPENDED : compte bloqué par l'admin -> accès interdit avec message dédié
 * - PENDING   : géré principalement par hostKycReadOnly (KYC non approuvé)
 */
export const accountStatusGuard = (req, res, next) => {
  const user = req.user;

  if (!user) {
    return ResponseHandler.unauthorized(
      res,
      req.t ? req.t('auth.middleware.user_not_found') : 'User not found. Please login again.'
    );
  }

  // Compte suspendu par admin : tout bloquer
  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    return ResponseHandler.forbidden(
      res,
      req.t
        ? req.t('auth.account.suspended_admin')
        : 'Your account has been suspended. Please contact the administrator.'
    );
  }

  // Email / OTP non vérifié : compte encore inactif
  if (user.accountStatus === ACCOUNT_STATUS.INACTIVE || !user.isVerified) {
    return ResponseHandler.forbidden(
      res,
      req.t
        ? req.t('auth.middleware.email_not_verified')
        : 'Please verify your email before accessing this resource.'
    );
  }

  // PENDING (ex: host avec KYC en attente) :
  // le détail des restrictions est géré par hostKycReadOnly.

  return next();
};
