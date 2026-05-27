const mongoose = require('mongoose');

const QueueSchema = new mongoose.Schema(
  {
    nextTokenNumber: {
      type: Number,
      default: 1
    },
    currentlyServing: {
      type: Number,
      default: 0
    },
    avgConsultTime: {
      type: Number,
      default: 5 // minutes — updated dynamically from real data
    },
    isPaused: {
      type: Boolean,
      default: false
    },
    totalServedToday: {
      type: Number,
      default: 0
    },
    lastResetDate: {
      type: String,
      default: () => new Date().toDateString()
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Queue', QueueSchema);
