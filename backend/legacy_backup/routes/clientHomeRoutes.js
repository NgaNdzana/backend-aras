import express from 'express';
import { getClientHome } from '../controllers/clientHomeController.js';
import { getDashboardClient } from '../controllers/clientHomeController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { accountStatusGuard } from '../middlewares/accountStatusMiddleware.js';
import { uploadProfileImage } from '../utils/cloudinaryUpload.js';
import { getProfileClient, updateProfileClient } from '../controllers/authController.js';

const router = express.Router();

// Client home (public, auth optional via Authorization header)
router.get('/home', getClientHome);

// Client dashboard (public, auth optional for recentlyViewed)
router.get('/dashboard/:clientId', getDashboardClient);

// Client profile (authenticated)
router.get('/me', protect, accountStatusGuard, getProfileClient);
router.put('/me', protect, accountStatusGuard, uploadProfileImage, updateProfileClient);

export default router;
