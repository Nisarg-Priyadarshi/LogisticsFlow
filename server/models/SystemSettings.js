import mongoose from 'mongoose';

export const ALLOWED_DATE_FORMATS = [
  'MMM D, YYYY',
  'DD/MM/YYYY',
  'MM/DD/YYYY',
  'YYYY-MM-DD',
];

const systemSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    appName: {
      type: String,
      required: [true, 'Application name is required'],
      trim: true,
      minlength: [2, 'Application name must be at least 2 characters'],
      maxlength: [80, 'Application name cannot exceed 80 characters'],
      default: 'LogisticsFlow',
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [120, 'Company name cannot exceed 120 characters'],
      default: 'LogisticsFlow Enterprise',
    },
    timezone: {
      type: String,
      required: [true, 'Timezone is required'],
      trim: true,
      default: 'Asia/Kolkata',
    },
    dateFormat: {
      type: String,
      required: [true, 'Date format is required'],
      enum: {
        values: ALLOWED_DATE_FORMATS,
        message: 'Invalid date format selection',
      },
      default: 'MMM D, YYYY',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'system_settings',
  }
);

const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);

export default SystemSettings;
