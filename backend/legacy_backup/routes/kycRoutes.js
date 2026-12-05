import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middlewares/authMiddleware.js';
import { accountStatusGuard } from '../middlewares/accountStatusMiddleware.js';
import { hostKycReadOnly } from '../middlewares/kycReadOnlyMiddleware.js';
import { uploadKycDocuments } from '../utils/cloudinaryUpload.js';
import { submitHostKyc, getKycStatus } from '../controllers/kycController.js';

const router = express.Router();

const kycLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: (req) => ({
    success: false,
    message: req.t ? req.t('auth.rate_limit') : 'Too many requests. Try again later.'
  })
});

router.post('/submit', protect, accountStatusGuard, hostKycReadOnly, kycLimiter, uploadKycDocuments, submitHostKyc);
router.get('/status', protect, accountStatusGuard, getKycStatus);

export default router;
