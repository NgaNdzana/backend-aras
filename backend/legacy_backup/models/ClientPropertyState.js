import mongoose from 'mongoose';

const clientPropertyStateSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientAccount',
      required: true,
      index: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    isFavorite: {
      type: Boolean,
      default: false,
      index: true,
    },
    lastViewedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

clientPropertyStateSchema.index({ clientId: 1, propertyId: 1 }, { unique: true });
clientPropertyStateSchema.index({ clientId: 1, isFavorite: 1, updatedAt: -1 });
clientPropertyStateSchema.index({ clientId: 1, lastViewedAt: -1 });

export default mongoose.model('ClientPropertyState', clientPropertyStateSchema);
