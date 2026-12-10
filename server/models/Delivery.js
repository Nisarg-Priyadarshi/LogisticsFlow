import mongoose from 'mongoose';
import {
  DELIVERY_PRIORITIES,
  DELIVERY_STATUSES,
} from '../utils/constants.js';
import geoPointSchema from './schemas/geoPointSchema.js';

const deliverySchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [40, 'Tracking ID cannot exceed 40 characters'],
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: [120, 'Customer name cannot exceed 120 characters'],
    },
    customerPhone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true,
      minlength: [7, 'Customer phone must be at least 7 characters'],
      maxlength: [20, 'Customer phone cannot exceed 20 characters'],
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [150, 'Customer email cannot exceed 150 characters'],
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid customer email address'],
      default: undefined,
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
      maxlength: [300, 'Pickup address cannot exceed 300 characters'],
    },
    pickupLocation: {
      type: geoPointSchema,
      default: undefined,
    },
    deliveryAddress: {
      type: String,
      required: [true, 'Delivery address is required'],
      trim: true,
      maxlength: [300, 'Delivery address cannot exceed 300 characters'],
    },
    deliveryLocation: {
      type: geoPointSchema,
      default: undefined,
    },
    packageDescription: {
      type: String,
      required: [true, 'Package description is required'],
      trim: true,
      maxlength: [500, 'Package description cannot exceed 500 characters'],
    },
    packageWeight: {
      type: Number,
      required: [true, 'Package weight is required'],
      min: [0.01, 'Package weight must be greater than 0'],
    },
    priority: {
      type: String,
      enum: {
        values: DELIVERY_PRIORITIES,
        message: 'Priority must be low, normal, high, or urgent',
      },
      default: 'normal',
    },
    status: {
      type: String,
      enum: {
        values: DELIVERY_STATUSES,
        message: 'Invalid delivery status',
      },
      default: 'pending',
    },
    expectedDeliveryAt: {
      type: Date,
      required: [true, 'Expected delivery timestamp is required'],
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy user reference is required'],
    },
    // Prepared for future OTP verification workflow
    otpHash: {
      type: String,
      default: null,
      select: false,
    },
    otpExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    otpAttempts: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
    otpResendCount: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
    otpLastSentAt: {
      type: Date,
      default: null,
      select: false,
    },
    otpVerified: {
      type: Boolean,
      default: false,
    },
    otpVerifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'deliveries',
  }
);

deliverySchema.index({ status: 1, priority: 1 });
deliverySchema.index({ createdBy: 1, createdAt: -1 });
deliverySchema.index({ expectedDeliveryAt: 1 });

deliverySchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.otpHash;
    delete ret.otpExpiresAt;
    delete ret.otpAttempts;
    delete ret.otpResendCount;
    delete ret.otpLastSentAt;
    return ret;
  },
});

const Delivery = mongoose.model('Delivery', deliverySchema);

export default Delivery;
