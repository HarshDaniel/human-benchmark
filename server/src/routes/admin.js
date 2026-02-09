const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { pool, query } = require('../db');
const { authenticate } = require('../auth');
const adminGuard = require('../middleware/admin');
const { cacheDel } = require('../redis');
const { CacheKey } = require('../cache-keys');

const router = Router();

// All admin routes require auth + admin
router.use(authenticate, adminGuard);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const q = query;

    const [userCount] = await q('SELECT COUNT(*) as count FROM users');
    const [scoreCount] = await q('SELECT COUNT(*) as count FROM scores');
    const [adminCount] = await q('SELECT COUNT(*) as count FROM users WHERE is_admin = 1');

    const gameStats = await q(`
      SELECT "gameId",
             COUNT(*) as plays,
             AVG(score) as "avgScore",
             MIN(score) as "minScore",
             MAX(score) as "maxScore"
      FROM scores
      GROUP BY "gameId"
    `);

    const recentUsers = await q(`
      SELECT username, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 5
    `);

    const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60;

    const dailyRegistrations = await q(
      `SELECT TO_CHAR(to_timestamp(created_at), 'YYYY-MM-DD') as date, COUNT(*)::int as count
       FROM users
       WHERE created_at >= $1
       GROUP BY TO_CHAR(to_timestamp(created_at), 'YYYY-MM-DD')
       ORDER BY date ASC`,
      [sevenDaysAgo],
    );

    const dailyScores = await q(
      `SELECT TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD') as date, COUNT(*)::int as count
       FROM scores
       WHERE timestamp >= $1
       GROUP BY TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD')
       ORDER BY date ASC`,
      [sevenDaysAgo * 1000],
    );

    const gamePopularity = await q(`
      SELECT "gameId", COUNT(*)::int as count
      FROM scores
      GROUP BY "gameId"
      ORDER BY count DESC
    `);

    const topPerformers = await q(`
      SELECT DISTINCT ON (s."gameId") s."gameId", s.username, s.score
      FROM scores s
      INNER JOIN (
        SELECT "gameId",
               CASE WHEN "gameId" = 'reaction' THEN MIN(score) ELSE MAX(score) END as "bestScore"
        FROM scores
        GROUP BY "gameId"
      ) best ON s."gameId" = best."gameId" AND s.score = best."bestScore"
    `);

    const scoresTrend = await q(
      `SELECT
         TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD') as date,
         "gameId",
         AVG(score) as "avgScore",
         COUNT(*)::int as count
       FROM scores
       WHERE timestamp >= $1
       GROUP BY TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD'), "gameId"
       ORDER BY date ASC`,
      [sevenDaysAgo * 1000],
    );

    return res.json({
      users: userCount.count,
      scores: scoreCount.count,
      admins: adminCount.count,
      gameStats,
      recentUsers,
      dailyRegistrations,
      dailyScores,
      gamePopularity,
      topPerformers,
      scoresTrend,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const search = req.query.search || '';
    const offset = (page - 1) * limit;

    let users, total;
    if (search) {
      users = await query(
        `SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
                COALESCE(s.score_count, 0) as score_count
         FROM users u
         LEFT JOIN (
           SELECT username, COUNT(*)::int as score_count
           FROM scores
           GROUP BY username
         ) s ON u.username = s.username
         WHERE u.username LIKE $1 OR u.email LIKE $2
         ORDER BY u.created_at DESC
         LIMIT $3 OFFSET $4`,
        [`%${search}%`, `%${search}%`, limit, offset],
      );
      total = await query(
        `SELECT COUNT(*) as count FROM users
         WHERE username LIKE $1 OR email LIKE $2`,
        [`%${search}%`, `%${search}%`],
      );
    } else {
      users = await query(
        `SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
                COALESCE(s.score_count, 0) as score_count
         FROM users u
         LEFT JOIN (
           SELECT username, COUNT(*)::int as score_count
           FROM scores
           GROUP BY username
         ) s ON u.username = s.username
         ORDER BY u.created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset],
      );
      total = await query('SELECT COUNT(*) as count FROM users');
    }

    return res.json({
      users,
      pagination: {
        page,
        limit,
        total: total[0].count,
        pages: Math.ceil(total[0].count / limit),
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await query(
      `SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
              COALESCE(s.score_count, 0) as score_count
       FROM users u
       LEFT JOIN (
         SELECT username, COUNT(*)::int as score_count
         FROM scores
         GROUP BY username
       ) s ON u.username = s.username
       WHERE u.id = $1`,
      [id],
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json(rows[0]);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/admin/users
router.post('/users', async (req, res) => {
  try {
    const { username, email, password, isAdmin } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const adminVal = isAdmin ? 1 : 0;

    const rows = await query(
      `INSERT INTO users (username, email, password, created_at, is_admin)
       VALUES ($1, $2, $3, CAST(EXTRACT(EPOCH FROM NOW()) AS INTEGER), $4)
       RETURNING id`,
      [username, email, hashedPassword, adminVal],
    );

    return res.json({ message: 'User created successfully', userId: rows[0].id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create user';
    return res.status(400).json({ message });
  }
});

// PUT /api/admin/users/:id
router.put('/users/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { username, email, password } = req.body;

    const userRows = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (!userRows.length) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = userRows[0];
    const oldUsername = user.username;

    // Check if new username is taken
    if (username && username !== user.username) {
      const existing = await query('SELECT id FROM users WHERE username = $1', [username]);
      if (existing.length) {
        return res.status(400).json({ message: 'Username already taken' });
      }
      // Update scores to new username
      await query('UPDATE scores SET username = $1 WHERE username = $2', [username, user.username]);

      // Invalidate cache for old and new username
      await Promise.all([
        cacheDel(CacheKey.userHighscores(oldUsername)),
        cacheDel(CacheKey.userHighscores(username)),
      ]);
    }

    const newUsername = username || user.username;
    const newEmail = email !== undefined ? (email ?? '') : user.email;
    let newPassword = user.password;
    if (password) {
      newPassword = await bcrypt.hash(password, 10);
    }

    await query(
      'UPDATE users SET username = $1, email = $2, password = $3 WHERE id = $4',
      [newUsername, newEmail, newPassword, id],
    );

    // Invalidate user session cache
    await cacheDel(CacheKey.userSession(id));

    return res.json({ message: 'User updated successfully' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update user';
    return res.status(400).json({ message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (req.user.id === id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const userRows = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (!userRows.length) {
      return res.status(400).json({ message: 'User not found' });
    }
    const user = userRows[0];

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM scores WHERE username = $1', [user.username]);
      await client.query('DELETE FROM users WHERE id = $1', [id]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    // Invalidate caches
    await Promise.all([
      cacheDel(CacheKey.userSession(id)),
      cacheDel(CacheKey.userHighscores(user.username)),
    ]);

    return res.json({ message: 'User deleted successfully' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete user';
    return res.status(400).json({ message });
  }
});

// PUT /api/admin/users/:id/admin
router.put('/users/:id/admin', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (req.user.id === id) {
      return res.status(400).json({ message: 'Cannot change your own admin status' });
    }

    const userRows = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (!userRows.length) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = userRows[0];
    const newAdmin = user.is_admin ? 0 : 1;

    await query('UPDATE users SET is_admin = $1 WHERE id = $2', [newAdmin, id]);

    // Invalidate user session cache
    await cacheDel(CacheKey.userSession(id));

    return res.json({ message: 'User admin status updated', isAdmin: !!newAdmin });
  } catch (err) {
    return res.status(404).json({ message: 'User not found' });
  }
});

// DELETE /api/admin/users/:id/progress
router.delete('/users/:id/progress', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    const userRows = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (!userRows.length) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = userRows[0];

    const result = await pool.query('DELETE FROM scores WHERE username = $1', [user.username]);
    const deletedCount = result.rowCount || 0;

    // Invalidate user's high scores cache
    await cacheDel(CacheKey.userHighscores(user.username));

    return res.json({
      message: 'User progress reset successfully',
      deletedScores: deletedCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to reset progress';
    return res.status(400).json({ message });
  }
});

module.exports = router;
