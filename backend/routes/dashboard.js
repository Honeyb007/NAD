const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const TrafficMetric = require('../models/TrafficMetric');
const AnomalyLog = require('../models/AnomalyLog');
const LoginAttempt = require('../models/LoginAttempt');

// GET /api/dashboard/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const totalAnomaliesToday = await AnomalyLog.countDocuments({
      createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
    });

    const latestTraffic = await TrafficMetric.findOne().sort({ createdAt: -1 });
    const totalLoginAttempts = await LoginAttempt.countDocuments({
      createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
    });
    const failedLogins = await LoginAttempt.countDocuments({
      success: false,
      createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
    });

    res.json({
      totalAnomaliesToday,
      totalPackets: latestTraffic?.totalPackets || 0,
      totalBytes: latestTraffic?.totalBytes || 0,
      uniqueSrcIps: latestTraffic?.uniqueSrcIps || 0,
      totalLoginAttempts,
      failedLogins
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/traffic?limit=30
router.get('/traffic', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 30;
    const metrics = await TrafficMetric.find()
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json(metrics.reverse());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/logins?limit=30
router.get('/logins', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 30;
    const logins = await LoginAttempt.find()
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json(logins.reverse());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;