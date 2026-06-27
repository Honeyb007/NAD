const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Hardcoded admin for thesis prototype (no admin model needed)
const ADMIN = {
  username: 'admin',
  // password: admin123 (hashed)
  password: '$2b$10$QZQr86I2sImQ6r8jM5Xb3.O23dOIATreS5.izSR8dqBAaalMD4.dy'
};

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (username !== ADMIN.username) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, ADMIN.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, username });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;