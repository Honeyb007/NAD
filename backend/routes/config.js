const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const SystemConfig = require('../models/SystemConfig');

// GET /api/config
router.get('/', protect, async (req, res) => {
  try {
    const configs = await SystemConfig.find();
    res.json(configs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/config/:key
router.patch('/:key', protect, async (req, res) => {
  try {
    const config = await SystemConfig.findOneAndUpdate(
      { key: req.params.key },
      { value: req.body.value, updatedAt: new Date() },
      { new: true }
    );
    if (!config) return res.status(404).json({ message: 'Config not found' });
    res.json({ message: 'Updated', config });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;