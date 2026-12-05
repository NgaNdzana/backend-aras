import ResponseHandler from '../utils/responseHandler.js';
import { USER_TYPES, KYC_STATUS } from '../utils/enums.js';

/**
 * If host KYC is not approved, allow only GET requests.
 * - CLIENT users: no restriction
 * - HOST users: if kycStatus !== 'approved' => only GET allowed
 */
export const hostKycReadOnly = (req, res, next) => {
  const user = req.user;
  const userType = req.userType || user?.userType;

  if (!user) {
    return ResponseHandler.unauthorized(res, 'Unauthorized access');
  }

  if (userType !== USER_TYPES.HOST) {
    return next();
  }

  if (user.kycStatus === KYC_STATUS.APPROVED) {
    return next();
  }

  // Autoriser explicitement la soumission KYC même si le KYC n'est pas approuvé.
  // Règle métier: un hôte peut soumettre / mettre à jour son dossier tant qu'il n'est pas approuvé.
  if (req.baseUrl === '/api/kyc' && req.path === '/submit' && req.method === 'POST') {
    return next();
  }

  if (req.method === 'GET') {
    return next();
  }

  return ResponseHandler.forbidden(
    res,
    req.t
      ? req.t('auth.kyc.read_only')
      : "KYC non approuvé : seules les opérations de lecture (GET) sont autorisées."
  );
};
