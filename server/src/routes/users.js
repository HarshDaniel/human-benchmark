const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { pool, query } = require('../db');
const { authenticate } = require('../auth');

const router = Router();

// GET /api/user/:username - Get user profile
router.get('/:username', authenticate, async (req, res) => {
  try {
    if (req.user.username !== req.params.username) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const rows = await query('SELECT username, email, created_at FROM users WHERE username = $1', [req.params.username]);
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      username: rows[0].username,
      email: rows[0].email,
      created_at: rows[0].created_at,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// PUT /api/user/:username - Update email
router.put('/:username', authenticate, async (req, res) => {
  try {
    if (req.user.username !== req.params.username) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { email } = req.body;
    await query('UPDATE users SET email = $1 WHERE username = $2', [email, req.params.username]);

    return res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// PUT /api/user/:username/password - Change password
router.put('/:username/password', authenticate, async (req, res) => {
  try {
    if (req.user.username !== req.params.username) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    // Validate new password complexity
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message: 'New password must contain at least one uppercase letter, one lowercase letter, one number, and one symbol',
      });
    }

    // Verify current password
    const rows = await query('SELECT password FROM users WHERE username = $1', [req.params.username]);
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const valid = await bcrypt.compare(currentPassword, rows[0].password);
    if (!valid) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password = $1 WHERE username = $2', [hashedPassword, req.params.username]);

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// DELETE /api/user/:username - Delete account
router.delete('/:username', authenticate, async (req, res) => {
  try {
    if (req.user.username !== req.params.username) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ message: 'Password is required for account deletion' });
    }

    // Verify password
    const rows = await query('SELECT password FROM users WHERE username = $1', [req.params.username]);
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const valid = await bcrypt.compare(password, rows[0].password);
    if (!valid) {
      return res.status(401).json({ message: 'Incorrect password' });
    }

    // Delete in a transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM scores WHERE username = $1', [req.params.username]);
      await client.query('DELETE FROM users WHERE username = $1', [req.params.username]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
