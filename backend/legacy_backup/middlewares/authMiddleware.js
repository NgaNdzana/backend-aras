import jwt from 'jsonwebtoken';
import ClientAccount from '../models/ClientAccount.js';
import HostAccount from '../models/HostAccount.js';
import config from '../config/index.js';
import ResponseHandler from '../utils/responseHandler.js';
import { ACCOUNT_STATUS, USER_TYPES } from '../utils/enums.js';

export const protect = async (req, res, next) => {
  try {
    let token;

    // Check if token exists in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return ResponseHandler.unauthorized(
        res,
        req.t ? req.t('auth.middleware.missing_token') : 'Not authorized. Please login to access this resource.'
      );
    }

    // Verify token
    const decoded = jwt.verify(token, config.jwt.secret);

    const normalizedUserType = decoded.userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
    const AccountModel = normalizedUserType === USER_TYPES.HOST ? HostAccount : ClientAccount;

    // Get user from token
    const user = await AccountModel.findById(decoded.id).select('-password');

    if (!user) {
      return ResponseHandler.unauthorized(
        res,
        req.t ? req.t('auth.middleware.user_not_found') : 'User not found. Please login again.'
      );
    }

    // Check if user is verified (skip in development for easier testing)
    if (!user.isVerified && config.isProd) {
      return ResponseHandler.forbidden(
        res,
        req.t ? req.t('auth.middleware.email_not_verified') : 'Please verify your email before accessing this resource.'
      );
    }

    // Compte suspendu : bloquer toute requête
    if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
      return ResponseHandler.forbidden(
        res,
        req.t
          ? req.t('auth.account.suspended_admin')
          : 'Your account has been suspended. Please contact the administrator.'
      );
    }

    // Attach user to request object
    req.user = user;
    req.userType = normalizedUserType;
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return ResponseHandler.unauthorized(
        res,
        req.t ? req.t('auth.middleware.invalid_token') : 'Invalid token. Please login again.'
      );
    }

    if (error.name === 'TokenExpiredError') {
      return ResponseHandler.unauthorized(
        res,
        req.t ? req.t('auth.middleware.expired_token') : 'Token expired. Please login again.'
      );
    }

    return ResponseHandler.serverError(
      res,
      req.t ? req.t('auth.middleware.failed') : 'Authentication failed',
      error
    );
  }
};

// Helper function to generate JWT token
export const generateToken = (user) => {
  const userId = typeof user === 'string' ? user : user?._id;
  const userType = typeof user === 'string' ? undefined : user?.userType;

  const normalizedUserType = userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;

  return jwt.sign({ id: userId, userType: normalizedUserType }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
};