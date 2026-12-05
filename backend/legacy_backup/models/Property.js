import mongoose from 'mongoose';
import { BILLING_UNIT, BOOKING_FLOW, PROPERTY_STATUS, PROPERTY_TYPES } from '../utils/enums.js';

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true,
    },
    coordinates: {
      type: [Number],
      required: true,
      // [lng, lat]
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length === 2;
        },
        message: 'coordinates must be [lng, lat]',
      },
    },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HostAccount',
      required: true,
      index: true,
    },

    // Type de propriété (enum): meubles | non_meubles | commercial
    propertyType: {
      type: String,
      enum: Object.values(PROPERTY_TYPES),
      required: true,
      index: true,
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PropertyCategory',
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    billingUnit: {
      type: String,
      enum: Object.values(BILLING_UNIT),
      default: BILLING_UNIT.NIGHT,
      trim: true,
    },

    bookingFlow: {
      type: String,
      enum: Object.values(BOOKING_FLOW),
      default: BOOKING_FLOW.RENT,
      index: true,
    },

    visitFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    addressText: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    zone: {
      type: String,
      trim: true,
      index: true,
    },

    location: {
      type: geoPointSchema,
      index: '2dsphere',
    },

    images: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: Object.values(PROPERTY_STATUS),
      default: PROPERTY_STATUS.PENDING,
      index: true,
    },

    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Tableau des _id clients ayant effectué une réservation (unicité des personnes)
    reservedBy: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'ClientAccount',
      default: [],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Core indexes for common queries
propertySchema.index({ status: 1, propertyType: 1, categoryId: 1, createdAt: -1 });
propertySchema.index({ status: 1, price: 1 });
propertySchema.index({ status: 1, ratingAvg: -1 });
propertySchema.index({ status: 1, propertyType: 1, categoryId: 1, reservedBy: 1 });

// OPTIMIZED: Compound indexes for search with geolocation
propertySchema.index({ 
  status: 1, 
  propertyType: 1, 
  location: '2dsphere',
  price: 1 
}, { name: 'geo_search_index' });

// OPTIMIZED: For city/zone search  
propertySchema.index({ 
  status: 1, 
  propertyType: 1,
  city: 1, 
  zone: 1,
  createdAt: -1 
}, { name: 'location_text_index' });

// OPTIMIZED: For most booked/recommended sorting
propertySchema.index({ 
  status: 1,
  propertyType: 1,
  ratingCount: -1,
  ratingAvg: -1,
  createdAt: -1
}, { name: 'popular_properties_index' });

// OPTIMIZED: For host properties queries
propertySchema.index({ 
  hostId: 1,
  status: 1,
  createdAt: -1
}, { name: 'host_properties_index' });

export default mongoose.model('Property', propertySchema);
