import ResponseHandler from '../utils/responseHandler.js';

export const protectAdmin = async (req, res, next) => {
  const token = req.headers?.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;

  if (!token) {
    return ResponseHandler.unauthorized(res, req.t ? req.t('auth.middleware.missing_token') : 'Not authorized.');
  }

  if (!process.env.ADMIN_API_TOKEN) {
    return ResponseHandler.serverError(res, 'Admin API token not configured');
  }

  if (token !== process.env.ADMIN_API_TOKEN) {
    return ResponseHandler.unauthorized(res, 'Not authorized.');
  }

  req.isAdmin = true;
  return next();
};
