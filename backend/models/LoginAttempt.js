const mongoose = require('mongoose');

const loginAttemptSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  username: { type: String, default: 'anonymous' },
  sourceIp: { type: String, required: true },
  success: { type: Boolean, required: true },
  service: { type: String, default: 'web-login' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LoginAttempt', loginAttemptSchema);