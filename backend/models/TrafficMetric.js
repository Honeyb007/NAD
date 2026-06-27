const mongoose = require('mongoose');

const trafficMetricSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  windowDurationSec: { type: Number, default: 60 },
  totalPackets: { type: Number, required: true },
  totalBytes: { type: Number, required: true },
  uniqueSrcIps: { type: Number, default: 0 },
  uniqueDstIps: { type: Number, default: 0 },
  tcpPackets: { type: Number, default: 0 },
  udpPackets: { type: Number, default: 0 },
  avgPacketSize: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TrafficMetric', trafficMetricSchema);