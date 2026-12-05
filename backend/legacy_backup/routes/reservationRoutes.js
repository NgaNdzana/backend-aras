import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { accountStatusGuard } from '../middlewares/accountStatusMiddleware.js';
import {
  quoteReservation,
  createReservation,
  getReservationById,
  listMyReservations,
  cancelReservation,
  confirmReservationPayment,
} from '../controllers/reservationController.js';

const router = express.Router();

router.post('/quote', protect, accountStatusGuard, quoteReservation);
router.post('/', protect, accountStatusGuard, createReservation);
router.get('/my', protect, accountStatusGuard, listMyReservations);
router.get('/:id', protect, accountStatusGuard, getReservationById);
router.post('/:id/cancel', protect, accountStatusGuard, cancelReservation);
router.post('/:id/payment-confirm', protect, accountStatusGuard, confirmReservationPayment);

export default router;
