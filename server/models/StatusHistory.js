import mongoose from 'mongoose';
import { DELIVERY_STATUSES } from '../utils/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      required: [true, 'deliveryId reference is required'],
    },
    previousStatus: {
      type: String,
      enum: {
        values: [null, ...DELIVERY_STATUSES],
        message: 'Invalid previous delivery status',
      },
      default: null,
    },
    newStatus: {
      type: String,
      required: [true, 'newStatus is required'],
      enum: {
        values: DELIVERY_STATUSES,
        message: 'Invalid new delivery status',
      },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'updatedBy user reference is required'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Note cannot exceed 500 characters'],
      default: '',
    },
    timestamp: {
      type: Date,
      required: [true, 'Status history timestamp is required'],
      default: Date.now,
    },
  },
  {
    collection: 'statushistories',
  }
);

statusHistorySchema.index({ deliveryId: 1, timestamp: -1 });
statusHistorySchema.index({ updatedBy: 1 });

const StatusHistory = mongoose.model('StatusHistory', statusHistorySchema);

export default StatusHistory;
