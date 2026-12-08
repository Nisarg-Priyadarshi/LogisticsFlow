import mongoose from 'mongoose';
import { ASSIGNMENT_STATUSES } from '../utils/constants.js';

const assignmentSchema = new mongoose.Schema(
  {
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      required: [true, 'deliveryId reference is required'],
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: [true, 'driverId reference is required'],
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'assignedBy user reference is required'],
    },
    assignedAt: {
      type: Date,
      required: [true, 'assignedAt timestamp is required'],
      default: Date.now,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    declinedAt: {
      type: Date,
      default: null,
    },
    declineReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Decline reason cannot exceed 500 characters'],
      default: '',
    },
    assignmentStatus: {
      type: String,
      enum: {
        values: ASSIGNMENT_STATUSES,
        message:
          'assignmentStatus must be assigned, accepted, declined, completed, or cancelled',
      },
      default: 'assigned',
    },
  },
  {
    timestamps: true,
    collection: 'assignments',
  }
);

assignmentSchema.index({ deliveryId: 1, assignedAt: -1 });
assignmentSchema.index({ driverId: 1, assignmentStatus: 1 });

const Assignment = mongoose.model('Assignment', assignmentSchema);

export default Assignment;
