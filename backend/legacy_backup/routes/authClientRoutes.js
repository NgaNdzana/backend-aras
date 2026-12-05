import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  registerClient,
  verifyEmailClient,
  completeClientRegistration,
  checkClientUsernameAvailability,
  resendVerificationCodeClient,
  loginClient,
  forgotPasswordClient,
  verifyResetOtpClient,
  resetPasswordClient,
  refreshTokenClient,
  googleAuthClient,
  appleAuthClient,
  googleCompleteClient,
  getProfileClient,
  updateProfileClient,
  changePasswordClient,
} from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { accountStatusGuard } from '../middlewares/accountStatusMiddleware.js';
import { uploadProfileImage } from '../utils/cloudinaryUpload.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: (req) => ({
    success: false,
    message: req.t ? req.t('auth.rate_limit') : 'Too many requests. Try again later.',
  }),
});

// Client Auth
router.post('/register', authLimiter, registerClient);
router.post('/verify-otp', authLimiter, verifyEmailClient);
router.post('/complete-registration', authLimiter, protect, completeClientRegistration);
router.get('/check-username', authLimiter, protect, checkClientUsernameAvailability);
router.post('/resend-otp', authLimiter, resendVerificationCodeClient);
router.post('/login', authLimiter, loginClient);
router.post('/forgot-password', authLimiter, forgotPasswordClient);
router.post('/verify-reset-otp', authLimiter, verifyResetOtpClient);
router.post('/reset-password', authLimiter, resetPasswordClient);
router.post('/token/refresh', authLimiter, refreshTokenClient);
router.post('/google', authLimiter, googleAuthClient);
// Apple Sign-In — body: { identityToken, firstName?, lastName? }
// firstName/lastName : UNIQUEMENT à la 1ère connexion Apple (une seule chance de les récupérer)
router.post('/apple', authLimiter, appleAuthClient);
router.post('/google/complete', authLimiter, googleCompleteClient);

// Protected
router.get('/me', protect, accountStatusGuard, getProfileClient);
router.put('/me', protect, accountStatusGuard, uploadProfileImage, updateProfileClient);
router.put('/update-password', protect, accountStatusGuard, changePasswordClient);

export default router;
