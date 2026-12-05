import mongoose from 'mongoose';
import { PROPERTY_TYPES } from '../utils/enums.js';

const propertyCategorySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    imagePath: {
      type: String,
      required: true,
      trim: true,
    },

    isStatic: {
      type: Boolean,
      default: false,
      index: true,
    },

    allowedPropertyTypes: {
      type: [String],
      default: [],
      enum: Object.values(PROPERTY_TYPES),
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

propertyCategorySchema.index({ slug: 1 }, { unique: true });
propertyCategorySchema.index({ allowedPropertyTypes: 1, isStatic: 1, slug: 1 });

export default mongoose.model('PropertyCategory', propertyCategorySchema);
