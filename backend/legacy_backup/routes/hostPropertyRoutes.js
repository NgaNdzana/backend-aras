import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { accountStatusGuard } from '../middlewares/accountStatusMiddleware.js';
import { hostKycReadOnly } from '../middlewares/kycReadOnlyMiddleware.js';
import { handleUploadError, uploadPropertyImages } from '../utils/cloudinaryUpload.js';
import {
  createPropertyDraft,
  updatePropertyStep1,
  updatePropertyStep2,
  updatePropertyStep3,
  updatePropertyStep4,
  uploadPropertyImagesForHost,
  getMyProperties,
  getMyPropertyById,
} from '../controllers/hostPropertyController.js';

const router = express.Router();

router.use(protect, accountStatusGuard, hostKycReadOnly);

router.post('/', uploadPropertyImages, handleUploadError, createPropertyDraft);
router.get('/my', getMyProperties);
router.get('/:id', getMyPropertyById);

router.patch('/:id/step-1', updatePropertyStep1);
router.patch('/:id/step-2', updatePropertyStep2);
router.patch('/:id/step-3', updatePropertyStep3);
router.patch('/:id/step-4', uploadPropertyImages, handleUploadError, updatePropertyStep4);

router.post('/:id/images', uploadPropertyImages, handleUploadError, uploadPropertyImagesForHost);

export default router;
