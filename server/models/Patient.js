const mongoose = require('mongoose');

const PatientSchema = new mongoose.Schema(
  {
    token: {
      type: Number,
      required: true,
      unique: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['waiting', 'serving', 'done', 'skipped'],
      default: 'waiting'
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    calledAt: {
      type: Date
    },
    servedAt: {
      type: Date
    }
  },
  { timestamps: false }
);

// Virtual: actual consultation time in minutes
PatientSchema.virtual('consultDuration').get(function () {
  if (this.calledAt && this.servedAt) {
    return (this.servedAt - this.calledAt) / 60000;
  }
  return null;
});

module.exports = mongoose.model('Patient', PatientSchema);
