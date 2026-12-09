import mongoose from 'mongoose';
import { DRIVER_AVAILABILITIES } from '../utils/constants.js';
import geoPointSchema from './schemas/geoPointSchema.js';

const driverSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Associated userId is required'],
      unique: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'License number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [40, 'License number cannot exceed 40 characters'],
    },
    vehicleType: {
      type: String,
      required: [true, 'Vehicle type is required'],
      trim: true,
      maxlength: [50, 'Vehicle type cannot exceed 50 characters'],
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Vehicle number cannot exceed 30 characters'],
    },
    availability: {
      type: String,
      enum: {
        values: DRIVER_AVAILABILITIES,
        message: 'Availability must be available, busy, or unavailable',
      },
      default: 'available',
    },
    currentLocation: {
      type: geoPointSchema,
      default: undefined,
    },
    locationUpdatedAt: {
      type: Date,
      default: null,
    },
    isLocationSharingEnabled: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'drivers',
  }
);

driverSchema.index({ availability: 1 });
driverSchema.index({ currentLocation: '2dsphere' }, { sparse: true });

const Driver = mongoose.model('Driver', driverSchema);

export default Driver;
