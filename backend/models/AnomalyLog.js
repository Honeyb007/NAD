const mongoose = require('mongoose');

const anomalyLogSchema = new mongoose.Schema({
  detectionTime: { type: Date, default: Date.now },
  type: { 
    type: String, 
    enum: ['traffic_spike', 'login_flood', 'unusual_protocol'],
    required: true 
  },
  severity: { 
    type: String, 
    enum: ['low', 'medium', 'high'],
    required: true 
  },
  metricValue: { type: Number, required: true },
  baselineValue: { type: Number, required: true },
  deviationScore: { type: Number, required: true },
  description: { type: String, required: true },
  acknowledged: { type: Boolean, default: false },
  metadata: { type: Object, default: {} },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AnomalyLog', anomalyLogSchema);