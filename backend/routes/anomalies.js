const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const AnomalyLog = require('../models/AnomalyLog');

// GET /api/anomalies
router.get('/', protect, async (req, res) => {
  try {
    const { severity, type, acknowledged } = req.query;
    const filter = {};
    if (severity) filter.severity = severity;
    if (type) filter.type = type;
    if (acknowledged !== undefined) filter.acknowledged = acknowledged === 'true';

    const anomalies = await AnomalyLog.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(anomalies);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/anomalies/:id/acknowledge
router.patch('/:id/acknowledge', protect, async (req, res) => {
  try {
    const anomaly = await AnomalyLog.findByIdAndUpdate(
      req.params.id,
      { acknowledged: true },
      { new: true }
    );
    if (!anomaly) return res.status(404).json({ message: 'Anomaly not found' });
    res.json({ message: 'Acknowledged', anomaly });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;