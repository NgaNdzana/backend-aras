import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  registerHost,
  verifyEmailHost,
  resendVerificationCodeHost,
  loginHost,
  forgotPasswordHost,
  verifyResetOtpHost,
  resetPasswordHost,
  refreshTokenHost,
  googleAuthHost,
  appleAuthHost,
  googleCompleteHost,
  getProfileHost,
  updateProfileHost,
  changePasswordHost,
} from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { accountStatusGuard } from '../middlewares/accountStatusMiddleware.js';
import { hostKycReadOnly } from '../middlewares/kycReadOnlyMiddleware.js';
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

// Host Auth
router.post('/register', authLimiter, registerHost);
router.post('/verify-otp', authLimiter, verifyEmailHost);
router.post('/resend-otp', authLimiter, resendVerificationCodeHost);
router.post('/login', authLimiter, loginHost);
router.post('/forgot-password', authLimiter, forgotPasswordHost);
router.post('/verify-reset-otp', authLimiter, verifyResetOtpHost);
router.post('/reset-password', authLimiter, resetPasswordHost);
router.post('/token/refresh', authLimiter, refreshTokenHost);
router.post('/google', authLimiter, googleAuthHost);
// Apple Sign-In — body: { identityToken, firstName?, lastName? }
router.post('/apple', authLimiter, appleAuthHost);
router.post('/google/complete', authLimiter, googleCompleteHost);

// Protected
router.get('/me', protect, accountStatusGuard, hostKycReadOnly, getProfileHost);
router.put('/me', protect, accountStatusGuard, hostKycReadOnly, uploadProfileImage, updateProfileHost);
router.put('/update-password', protect, accountStatusGuard, hostKycReadOnly, changePasswordHost);

export default router;
