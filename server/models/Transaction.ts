import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    currency: {
      type: String,
      enum: ['USD', 'KHR'],
      required: true,
      default: 'USD',
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    paymentMethod: {
      type: String,
      required: true,
      trim: true,
      default: 'cash',
      maxlength: 40,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ date: -1, createdAt: -1 });

export const TransactionModel =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
