const mongoose = require('mongoose');

const alertHistorySchema = new mongoose.Schema({
  anomalyId: { type: mongoose.Schema.Types.ObjectId, ref: 'AnomalyLog', required: true },
  type: { type: String, enum: ['popup', 'email', 'both'], required: true },
  recipient: { type: String, required: true },
  sentAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['sent', 'failed', 'delivered'], default: 'sent' },
  content: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AlertHistory', alertHistorySchema);