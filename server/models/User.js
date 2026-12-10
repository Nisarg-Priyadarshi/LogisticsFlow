import mongoose from 'mongoose';
import { USER_ROLES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      enum: {
        values: USER_ROLES,
        message: 'Role must be admin, manager, or driver',
      },
      default: 'driver',
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Phone number must be at least 7 characters'],
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    preferences: {
      appearance: {
        theme: {
          type: String,
          enum: {
            values: ['light', 'dark'],
            message: 'Theme must be light or dark',
          },
          default: 'light',
        },
        sidebarCollapsed: {
          type: Boolean,
          default: false,
        },
      },
      notifications: {
        newAssignments: { type: Boolean, default: true },
        assignmentResponses: { type: Boolean, default: true },
        deliveryStatusUpdates: { type: Boolean, default: true },
        failedDeliveries: { type: Boolean, default: true },
        successfulDeliveries: { type: Boolean, default: true },
        returnedDeliveries: { type: Boolean, default: true },
      },
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ role: 1, isActive: 1 });

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

export default User;
