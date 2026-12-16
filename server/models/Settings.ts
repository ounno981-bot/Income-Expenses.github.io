import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    exchangeRate: {
      type: Number,
      required: true,
      default: 4100,
      min: 100,
      max: 100000,
    },
    displayCurrency: {
      type: String,
      enum: ['USD', 'KHR'],
      required: true,
      default: 'USD',
    },
  },
  {
    timestamps: true,
  }
);

export const SettingsModel =
  mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
