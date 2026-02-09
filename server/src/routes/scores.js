const { Router } = require('express');
const { query } = require('../db');
const { authenticate } = require('../auth');
const { cacheGet, cacheSet, cacheDel } = require('../redis');
const { CacheTTL, CacheKey } = require('../cache-keys');

const router = Router();

// GET /api/leaderboard/:gameId - Public endpoint
router.get('/leaderboard/:gameId', async (req, res) => {
  try {
    const { gameId } = req.params;
    const cacheKey = CacheKey.leaderboard(gameId);

    const cached = await cacheGet(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const higherIsBetter = ['memory', 'visual', 'typing', 'aim', 'chimp'].includes(gameId);
    const agg = higherIsBetter ? 'MAX' : 'MIN';
    const order = higherIsBetter ? 'DESC' : 'ASC';

    const rows = await query(
      `SELECT username, ${agg}(score) as score
       FROM scores
       WHERE "gameId" = $1
       GROUP BY username
       ORDER BY score ${order}
       LIMIT 10`,
      [gameId],
    );

    const leaderboard = rows.map((row, i) => ({
      rank: i + 1,
      username: row.username,
      score: row.score,
    }));

    await cacheSet(cacheKey, leaderboard, CacheTTL.LEADERBOARD);
    return res.json(leaderboard);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/scores/:username - Get user's recent scores
router.get('/scores/:username', authenticate, async (req, res) => {
  try {
    if (req.user.username !== req.params.username) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const rows = await query(
      `SELECT id, username, "gameId", score, timestamp
       FROM scores
       WHERE username = $1
       ORDER BY timestamp DESC
       LIMIT 50`,
      [req.params.username],
    );

    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/highscores/:username - Get user's best per game
router.get('/highscores/:username', authenticate, async (req, res) => {
  try {
    if (req.user.username !== req.params.username) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const rows = await query(
      `SELECT
         "gameId",
         CASE
           WHEN "gameId" IN ('memory', 'visual', 'typing', 'aim', 'chimp') THEN MAX(score)
           ELSE MIN(score)
         END as score
       FROM scores
       WHERE username = $1
       GROUP BY "gameId"`,
      [req.params.username],
    );

    const highScores = {};
    rows.forEach((row) => {
      highScores[row.gameId] = row.score;
    });

    return res.json(highScores);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/scores - Submit a score
router.post('/scores', authenticate, async (req, res) => {
  try {
    const { id, username, gameId, score, timestamp } = req.body;

    if (req.user.username !== username) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (!gameId || score === undefined) {
      return res.status(400).json({ message: 'Invalid score data' });
    }

    const ts = timestamp || Date.now();
    await query(
      `INSERT INTO scores (id, username, "gameId", score, timestamp)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, username, gameId, score, ts],
    );

    // Invalidate related caches
    await Promise.all([
      cacheDel(CacheKey.leaderboard(gameId)),
      cacheDel(CacheKey.userHighscores(username)),
    ]);

    return res.json({ message: 'Score saved successfully' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
