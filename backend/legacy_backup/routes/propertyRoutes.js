import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { listProperties, getPropertyById, getPropertyShortDetails, getPropertyReviewsDetails, setFavorite, getFavoritesByUserId } from '../controllers/propertyController.js';
import hostPropertyRoutes from './hostPropertyRoutes.js';

const router = express.Router();

// Public listing + filters. favorites/recent will require auth inside controller.
router.get('/', listProperties);

// Host creation flow (wizard)
router.use('/host', hostPropertyRoutes);

// Protected (client) — list of favorite properties for a given user (MUST be before /:id)
router.get('/favorites/:userId', protect, getFavoritesByUserId);

// Public short details dedicated for quick property preview
router.get('/:id/short-details', getPropertyShortDetails);

// Public reviews/comments details for frontend property details view
router.get('/:id/reviews-details', getPropertyReviewsDetails);

// Public details (but will include isFavorite and update lastViewedAt if authenticated client)
router.get('/:id', getPropertyById);

// Protected (client)
router.post('/:id/favorite', protect, setFavorite);

export default router;
