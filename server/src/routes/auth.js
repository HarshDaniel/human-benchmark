const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { signToken } = require('../auth');

const router = Router();

// POST /api/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validation
    if (!username || typeof username !== 'string' || username.length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters long' });
    }
    if (!password || typeof password !== 'string') {
      return res.status(400).json({ message: 'Password is required' });
    }

    const rows = await query('SELECT * FROM users WHERE username = $1', [username]);
    if (!rows.length) {
      return res.status(400).json({ message: 'Invalid username or password' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ message: 'Invalid username or password' });
    }

    const token = signToken({ username: user.username, sub: user.id, isAdmin: user.is_admin });

    return res.json({
      token,
      username: user.username,
      message: 'Logged in successfully',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || typeof username !== 'string' || username.length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters long' });
    }
    if (username.length > 30) {
      return res.status(400).json({ message: 'Username must not exceed 30 characters' });
    }
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ message: 'Email is required' });
    }
    // Basic email check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    if (email.length > 100) {
      return res.status(400).json({ message: 'Email must not exceed 100 characters' });
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }
    if (password.length > 100) {
      return res.status(400).json({ message: 'Password must not exceed 100 characters' });
    }
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const rows = await query(
      `INSERT INTO users (username, email, password, created_at, is_admin)
       VALUES ($1, $2, $3, CAST(EXTRACT(EPOCH FROM NOW()) AS INTEGER), 0)
       RETURNING id, username, is_admin`,
      [username, email, hashedPassword],
    );

    const newUser = rows[0];
    const token = signToken({ username: newUser.username, sub: newUser.id, isAdmin: newUser.is_admin });

    return res.json({
      token,
      username: newUser.username,
      message: 'User registered successfully',
    });
  } catch (err) {
    if (err.code === '23505' || (err.message && err.message.includes('unique'))) {
      return res.status(400).json({ message: 'Username already exists' });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
