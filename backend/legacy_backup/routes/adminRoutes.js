import express from 'express';

import { protectAdmin } from '../middlewares/adminAuthMiddleware.js';
import { approveProperty, listPropertiesForAdmin, rejectProperty } from '../controllers/adminController.js';

const router = express.Router();

router.use(protectAdmin);

router.get('/properties', listPropertiesForAdmin);
router.patch('/properties/:id/approve', approveProperty);
router.patch('/properties/:id/reject', rejectProperty);

export default router;
