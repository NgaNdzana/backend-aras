import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation',
      required: false,
      index: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientAccount',
      required: false,
      index: true,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HostAccount',
      required: false,
      index: true,
    },

    // reservation_payment: client -> plateforme
    // payout_host: plateforme -> host
    type: {
      type: String,
      enum: ['reservation_payment', 'payout_host'],
      required: true,
      index: true,
    },

    // client_to_platform, platform_to_host, refund_to_client, etc.
    direction: {
      type: String,
      enum: ['client_to_platform', 'platform_to_host', 'platform_to_client'],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      default: 'XAF',
      trim: true,
    },

    status: {
      type: String,
      enum: ['pending', 'validated', 'cancelled'],
      default: 'pending',
      index: true,
    },

    metadata: {
      type: Object,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ clientId: 1, createdAt: -1 });
transactionSchema.index({ hostId: 1, createdAt: -1 });
transactionSchema.index({ reservationId: 1, createdAt: -1 });

export default mongoose.model('Transaction', transactionSchema);
