import mongoose from 'mongoose';
import ResponseHandler from '../utils/responseHandler.js';
import { BOOKING_FLOW, PAYMENT_STATUS, RESERVATION_STATUS, USER_TYPES } from '../utils/enums.js';
import Transaction from '../models/Transaction.js';
import Property from '../models/Property.js';
import Reservation from '../models/Reservation.js';

const parsePositiveInt = (value, defaultValue, { min = 1, max = 50 } = {}) => {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return defaultValue;
  return Math.max(min, Math.min(max, n));
};

const normalizeDateOnly = (dateLike) => {
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return null;
  // normalize to 00:00:00 UTC to treat it as a date-only input
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const addDaysUtc = (d, days) => new Date(d.getTime() + days * 24 * 60 * 60 * 1000);

const nightsBetween = (start, end) => {
  const ms = end.getTime() - start.getTime();
  return Math.ceil(ms / (24 * 60 * 60 * 1000));
};

const requireClient = (req, res) => {
  if (!req.user || req.userType !== USER_TYPES.CLIENT) {
    return ResponseHandler.unauthorized(res, req.t('auth.middleware.missing_token'));
  }
  return null;
};

const getActiveStatuses = () => [
  RESERVATION_STATUS.PENDING_PAYMENT,
  RESERVATION_STATUS.PENDING,
  RESERVATION_STATUS.CONFIRMED,
];

const computeQuote = ({ property, startDate, endDate }) => {
  if (property.bookingFlow === BOOKING_FLOW.VISIT) {
    const unitPrice = Number(property.visitFee || 0);
    return {
      reservationType: BOOKING_FLOW.VISIT,
      pricingSnapshot: {
        mode: 'visit_fee',
        unitPrice,
        nights: 0,
        total: unitPrice,
        currency: 'XAF',
      },
      startDate,
      endDate: null,
    };
  }

  // rent (nightly)
  const unitPrice = Number(property.price || 0);
  const n = nightsBetween(startDate, endDate);
  return {
    reservationType: BOOKING_FLOW.RENT,
    pricingSnapshot: {
      mode: 'nightly_rent',
      unitPrice,
      nights: n,
      total: unitPrice * n,
      currency: 'XAF',
    },
    startDate,
    endDate,
  };
};

const checkConflict = async ({ propertyId, reservationType, startDate, endDate }) => {
  const activeStatuses = getActiveStatuses();

  if (reservationType === BOOKING_FLOW.VISIT) {
    // day-based blocking: any active reservation with same date conflicts
    const dayStart = startDate;
    const dayEndExclusive = addDaysUtc(startDate, 1);

    const conflict = await Reservation.exists({
      propertyId,
      status: { $in: activeStatuses },
      startDate: { $gte: dayStart, $lt: dayEndExclusive },
      reservationType: BOOKING_FLOW.VISIT,
    });

    return Boolean(conflict);
  }

  // rent overlap: (existing.start < end) && (existing.end > start)
  const conflict = await Reservation.exists({
    propertyId,
    status: { $in: activeStatuses },
    reservationType: BOOKING_FLOW.RENT,
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
  });

  return Boolean(conflict);
};

export const quoteReservation = async (req, res) => {
  try {
    const authErr = requireClient(req, res);
    if (authErr) return authErr;

    const propertyId = req.body?.propertyId;
    if (!mongoose.Types.ObjectId.isValid(propertyId)) return ResponseHandler.validationError(res, req.t('reservation.property_id_invalid'));

    const property = await Property.findOne({ _id: propertyId, status: 'published' }).select('hostId bookingFlow visitFee price');
    if (!property) return ResponseHandler.notFound(res, req.t('property.not_found'));

    const startDate = normalizeDateOnly(req.body?.startDate);
    if (!startDate) return ResponseHandler.validationError(res, req.t('reservation.start_date_invalid'));

    let endDate = null;
    if (property.bookingFlow === BOOKING_FLOW.RENT) {
      endDate = normalizeDateOnly(req.body?.endDate);
      if (!endDate) return ResponseHandler.validationError(res, req.t('reservation.end_date_invalid'));
      if (endDate <= startDate) return ResponseHandler.validationError(res, req.t('reservation.end_date_after_start'));
    }

    const quote = computeQuote({ property, startDate, endDate });
    const hasConflict = await checkConflict({ propertyId: property._id, reservationType: quote.reservationType, startDate: quote.startDate, endDate: quote.endDate });

    return ResponseHandler.success(res, {
      propertyId: String(property._id),
      reservationType: quote.reservationType,
      startDate: quote.startDate,
      endDate: quote.endDate,
      pricingSnapshot: quote.pricingSnapshot,
      availability: { isAvailable: !hasConflict },
    });
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('reservation.quote.failed'), error);
  }
};

export const createReservation = async (req, res) => {
  try {
    const authErr = requireClient(req, res);
    if (authErr) return authErr;

    const propertyId = req.body?.propertyId;
    if (!mongoose.Types.ObjectId.isValid(propertyId)) return ResponseHandler.validationError(res, req.t('reservation.property_id_invalid'));

    const property = await Property.findOne({ _id: propertyId, status: 'published' }).select('hostId bookingFlow visitFee price');
    if (!property) return ResponseHandler.notFound(res, req.t('property.not_found'));

    const startDate = normalizeDateOnly(req.body?.startDate);
    if (!startDate) return ResponseHandler.validationError(res, req.t('reservation.start_date_invalid'));

    let endDate = null;
    if (property.bookingFlow === BOOKING_FLOW.RENT) {
      endDate = normalizeDateOnly(req.body?.endDate);
      if (!endDate) return ResponseHandler.validationError(res, req.t('reservation.end_date_invalid'));
      if (endDate <= startDate) return ResponseHandler.validationError(res, req.t('reservation.end_date_after_start'));
    }

    const quote = computeQuote({ property, startDate, endDate });
    const hasConflict = await checkConflict({ propertyId: property._id, reservationType: quote.reservationType, startDate: quote.startDate, endDate: quote.endDate });

    if (hasConflict) return ResponseHandler.conflict(res, req.t('reservation.dates_not_available'));

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const autoConfirmAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    const reservation = await Reservation.create({
      propertyId: property._id,
      clientId: req.user._id,
      hostId: property.hostId,
      reservationType: quote.reservationType,
      startDate: quote.startDate,
      endDate: quote.endDate,
      status: RESERVATION_STATUS.PENDING_PAYMENT,
      paymentStatus: PAYMENT_STATUS.UNPAID,
      expiresAt,
      autoConfirmAt,
      pricingSnapshot: quote.pricingSnapshot,
    });

    return ResponseHandler.created(res, req.t('reservation.created'), reservation);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('reservation.create.failed'), error);
  }
};

export const getReservationById = async (req, res) => {
  try {
    const authErr = requireClient(req, res);
    if (authErr) return authErr;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return ResponseHandler.notFound(res, req.t('reservation.not_found'));

    const reservation = await Reservation.findOne({ _id: id, clientId: req.user._id })
      .populate('propertyId', 'title images propertyType categoryId')
      .select('-__v')
      .lean();

    if (!reservation) return ResponseHandler.notFound(res, req.t('reservation.not_found'));

    return ResponseHandler.success(res, reservation);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('reservation.get.failed'), error);
  }
};

export const listMyReservations = async (req, res) => {
  try {
    const authErr = requireClient(req, res);
    if (authErr) return authErr;

    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 20, { min: 1, max: 50 });

    const filter = { clientId: req.user._id };

    const totalItems = await Reservation.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limit) || 0;

    const items = await Reservation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('propertyId', 'title images propertyType categoryId')
      .select('-__v')
      .lean();

    return ResponseHandler.successWithPagination(
      res,
      items,
      {
        currentPage: page,
        pageSize: limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      200
    );
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('reservation.list.failed'), error);
  }
};

export const cancelReservation = async (req, res) => {
  try {
    const authErr = requireClient(req, res);
    if (authErr) return authErr;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return ResponseHandler.notFound(res, req.t('reservation.not_found'));

    const reservation = await Reservation.findOne({ _id: id, clientId: req.user._id });
    if (!reservation) return ResponseHandler.notFound(res, req.t('reservation.not_found'));

    if (reservation.status === RESERVATION_STATUS.CANCELLED || reservation.status === RESERVATION_STATUS.EXPIRED) {
      return ResponseHandler.successWithMessage(res, req.t('reservation.already_closed'), reservation);
    }

    reservation.status = RESERVATION_STATUS.CANCELLED;
    await reservation.save();

    return ResponseHandler.successWithMessage(res, req.t('reservation.cancelled'), reservation);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('reservation.cancel.failed'), error);
  }
};

/**
 * Confirme le paiement d'une réservation côté client.
 * Met paymentStatus à 'paid' et crée une Transaction 'reservation_payment'.
 */
export const confirmReservationPayment = async (req, res) => {
  try {
    const authErr = requireClient(req, res);
    if (authErr) return authErr;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return ResponseHandler.notFound(res, req.t('reservation.not_found'));

    const reservation = await Reservation.findOne({ _id: id, clientId: req.user._id });
    if (!reservation) return ResponseHandler.notFound(res, req.t('reservation.not_found'));

    if (reservation.paymentStatus === PAYMENT_STATUS.PAID) {
      return ResponseHandler.successWithMessage(res, req.t('reservation.payment_already_confirmed'), reservation);
    }

    const bodyAmount = Number(req.body?.amount);
    const amount = Number.isFinite(bodyAmount) && bodyAmount > 0
      ? bodyAmount
      : Number(reservation.pricingSnapshot?.total || 0);

    if (!Number.isFinite(amount) || amount <= 0) return ResponseHandler.validationError(res, req.t('reservation.payment.invalid_amount'));

    const currency = reservation.pricingSnapshot?.currency || 'XAF';
    const metadata = req.body?.metadata || {};

    reservation.paymentStatus = PAYMENT_STATUS.PAID;
    await reservation.save();

    await Transaction.create({
      reservationId: reservation._id,
      clientId: reservation.clientId,
      hostId: reservation.hostId,
      type: 'reservation_payment',
      direction: 'client_to_platform',
      amount,
      currency,
      status: 'validated',
      metadata,
    });

    return ResponseHandler.successWithMessage(res, req.t('reservation.payment_confirmed'), reservation);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('reservation.payment.confirm_failed'), error);
  }
};

/**
 * Helper exportable pour un job d'auto-confirmation :
 * - confirme les réservations payées dont autoConfirmAt est dépassé.
 */
export const autoConfirmDueReservations = async () => {
  const now = new Date();

  const candidates = await Reservation.find({
    status: { $in: [RESERVATION_STATUS.PENDING_PAYMENT, RESERVATION_STATUS.PENDING] },
    paymentStatus: PAYMENT_STATUS.PAID,
    autoConfirmAt: { $ne: null, $lte: now },
  });

  for (const reservation of candidates) {
    if (
      reservation.status === RESERVATION_STATUS.CANCELLED ||
      reservation.status === RESERVATION_STATUS.EXPIRED ||
      reservation.status === RESERVATION_STATUS.REJECTED
    ) {
      // Ne pas modifier les réservations déjà clôturées
      continue;
    }

    reservation.status = RESERVATION_STATUS.CONFIRMED;
    await reservation.save();
  }
};

