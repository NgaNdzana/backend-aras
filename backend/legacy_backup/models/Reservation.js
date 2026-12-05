import mongoose from 'mongoose';
import { PAYMENT_STATUS, RESERVATION_STATUS } from '../utils/enums.js';

const reservationSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientAccount',
      required: true,
      index: true,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HostAccount',
      required: true,
      index: true,
    },

    reservationType: {
      type: String,
      enum: ['rent', 'visit'],
      required: true,
      index: true,
    },

    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
      default: null,
      index: true,
    },

    status: {
      type: String,
      enum: Object.values(RESERVATION_STATUS),
      default: RESERVATION_STATUS.PENDING,
      index: true,
    },

    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.UNPAID,
      index: true,
    },

    autoConfirmAt: {
      type: Date,
      default: null,
      index: true,
    },

    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },

    pricingSnapshot: {
      mode: {
        type: String,
        enum: ['nightly_rent', 'visit_fee'],
        required: true,
      },
      unitPrice: {
        type: Number,
        required: true,
        min: 0,
      },
      nights: {
        type: Number,
        default: 0,
        min: 0,
      },
      total: {
        type: Number,
        required: true,
        min: 0,
      },
      currency: {
        type: String,
        default: 'XAF',
        trim: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

reservationSchema.index({ propertyId: 1, status: 1, startDate: 1, endDate: 1 });
reservationSchema.index({ clientId: 1, createdAt: -1 });
reservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Reservation', reservationSchema);
