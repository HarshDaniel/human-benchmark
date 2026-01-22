const express = require('express');
const bcrypt = require('bcryptjs');
const path = require('path');
const { body, param, query, validationResult } = require('express-validator');
const { authenticateJWT } = require('../middleware');
const { requireAdmin } = require('../adminMiddleware');

const router = express.Router();

// Validation Middleware
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

let db;

function setDb(database) {
    db = database;
}

// Get admin stats
router.get('/stats',
    authenticateJWT,
    requireAdmin,
    async (req, res) => {
        try {
            const userCount = await db.get('SELECT COUNT(*) as count FROM users');
            const scoreCount = await db.get('SELECT COUNT(*) as count FROM scores');
            const adminCount = await db.get('SELECT COUNT(*) as count FROM users WHERE is_admin = 1');

            // Game stats with min/max scores
            const gameStats = await db.all(`
                SELECT gameId, 
                       COUNT(*) as plays, 
                       AVG(score) as avgScore,
                       MIN(score) as minScore,
                       MAX(score) as maxScore
                FROM scores 
                GROUP BY gameId
            `);

            const recentUsers = await db.all(`
                SELECT username, created_at 
                FROM users 
                ORDER BY created_at DESC 
                LIMIT 5
            `);

            // Daily user registrations (last 7 days)
            const sevenDaysAgo = Math.floor(Date.now() / 1000) - (7 * 24 * 60 * 60);
            const dailyRegistrations = await db.all(`
                SELECT date(created_at, 'unixepoch') as date, COUNT(*) as count
                FROM users
                WHERE created_at >= ?
                GROUP BY date(created_at, 'unixepoch')
                ORDER BY date ASC
            `, [sevenDaysAgo]);

            // Daily scores (last 7 days)
            const dailyScores = await db.all(`
                SELECT date(timestamp / 1000, 'unixepoch') as date, COUNT(*) as count
                FROM scores
                WHERE timestamp >= ?
                GROUP BY date(timestamp / 1000, 'unixepoch')
                ORDER BY date ASC
            `, [sevenDaysAgo * 1000]);

            // Game popularity distribution
            const gamePopularity = await db.all(`
                SELECT gameId, COUNT(*) as count
                FROM scores
                GROUP BY gameId
                ORDER BY count DESC
            `);

            // Top performers by game
            const topPerformers = await db.all(`
                SELECT s.gameId, s.username, s.score
                FROM scores s
                INNER JOIN (
                    SELECT gameId, 
                           CASE WHEN gameId = 'reaction' THEN MIN(score) ELSE MAX(score) END as bestScore
                    FROM scores
                    GROUP BY gameId
                ) best ON s.gameId = best.gameId AND s.score = best.bestScore
                GROUP BY s.gameId
            `);

            // Average scores over time by game (last 7 days)
            const scoresTrend = await db.all(`
                SELECT 
                    date(timestamp / 1000, 'unixepoch') as date,
                    gameId,
                    AVG(score) as avgScore,
                    COUNT(*) as count
                FROM scores
                WHERE timestamp >= ?
                GROUP BY date(timestamp / 1000, 'unixepoch'), gameId
                ORDER BY date ASC
            `, [sevenDaysAgo * 1000]);

            res.json({
                users: userCount.count,
                scores: scoreCount.count,
                admins: adminCount.count,
                gameStats,
                recentUsers,
                dailyRegistrations,
                dailyScores,
                gamePopularity,
                topPerformers,
                scoresTrend
            });
        } catch (error) {
            console.error('Admin stats error:', error);
            res.status(500).json({ error: 'Failed to fetch stats' });
        }
    });

// Get users list
router.get('/users',
    authenticateJWT,
    requireAdmin,
    [
        query('page').optional().isInt({ min: 1 }).toInt(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('search').optional().trim().escape()
    ],
    validateRequest,
    async (req, res) => {
        const page = req.query.page || 1;
        const limit = req.query.limit || 20;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;

        try {
            let users, total;
            if (search) {
                users = await db.all(`
                    SELECT id, username, email, is_admin, created_at,
                           (SELECT COUNT(*) FROM scores WHERE scores.username = users.username) as score_count
                    FROM users 
                    WHERE username LIKE ? OR email LIKE ?
                    ORDER BY created_at DESC
                    LIMIT ? OFFSET ?
                `, [`%${search}%`, `%${search}%`, limit, offset]);
                total = await db.get(`
                    SELECT COUNT(*) as count FROM users 
                    WHERE username LIKE ? OR email LIKE ?
                `, [`%${search}%`, `%${search}%`]);
            } else {
                users = await db.all(`
                    SELECT id, username, email, is_admin, created_at,
                           (SELECT COUNT(*) FROM scores WHERE scores.username = users.username) as score_count
                    FROM users 
                    ORDER BY created_at DESC
                    LIMIT ? OFFSET ?
                `, [limit, offset]);
                total = await db.get('SELECT COUNT(*) as count FROM users');
            }

            res.json({
                users,
                pagination: {
                    page,
                    limit,
                    total: total.count,
                    pages: Math.ceil(total.count / limit)
                }
            });
        } catch (error) {
            console.error('Admin users error:', error);
            res.status(500).json({ error: 'Failed to fetch users' });
        }
    });

// Create new user (admin)
router.post('/users',
    authenticateJWT,
    requireAdmin,
    [
        body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters').escape(),
        body('email').optional({ nullable: true, checkFalsy: true }).isEmail().withMessage('Invalid email').normalizeEmail(),
        body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
        body('isAdmin').optional().isBoolean()
    ],
    validateRequest,
    async (req, res) => {
        const { username, email, password, isAdmin } = req.body;

        try {
            // Check if username already exists
            const existing = await db.get('SELECT id FROM users WHERE username = ?', [username]);
            if (existing) {
                return res.status(400).json({ error: 'Username already exists' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Create user
            const result = await db.run(
                'INSERT INTO users (username, email, password, is_admin) VALUES (?, ?, ?, ?)',
                [username, email || null, hashedPassword, isAdmin ? 1 : 0]
            );

            console.log(`Admin ${req.user.username} created user ${username}`);
            res.status(201).json({
                message: 'User created successfully',
                userId: result.lastID
            });
        } catch (error) {
            console.error('Admin create user error:', error);
            res.status(500).json({ error: 'Failed to create user' });
        }
    });

// Delete user
router.delete('/users/:id',
    authenticateJWT,
    requireAdmin,
    [
        param('id').isInt().toInt()
    ],
    validateRequest,
    async (req, res) => {
        const { id } = req.params;

        // Prevent self-deletion
        if (req.user.id === id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        try {
            const user = await db.get('SELECT username FROM users WHERE id = ?', [id]);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Delete user's scores
            await db.run('DELETE FROM scores WHERE username = ?', [user.username]);
            // Delete user
            await db.run('DELETE FROM users WHERE id = ?', [id]);

            console.log(`Admin ${req.user.username} deleted user ${user.username}`);
            res.json({ message: 'User deleted successfully' });
        } catch (error) {
            console.error('Admin delete user error:', error);
            res.status(500).json({ error: 'Failed to delete user' });
        }
    });

// Toggle admin status
router.put('/users/:id/admin',
    authenticateJWT,
    requireAdmin,
    [
        param('id').isInt().toInt()
    ],
    validateRequest,
    async (req, res) => {
        const { id } = req.params;

        // Prevent self-demotion
        if (req.user.id === id) {
            return res.status(400).json({ error: 'Cannot change your own admin status' });
        }

        try {
            const user = await db.get('SELECT id, username, is_admin FROM users WHERE id = ?', [id]);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            const newStatus = user.is_admin ? 0 : 1;
            await db.run('UPDATE users SET is_admin = ? WHERE id = ?', [newStatus, id]);

            console.log(`Admin ${req.user.username} ${newStatus ? 'promoted' : 'demoted'} user ${user.username}`);
            res.json({
                message: `User ${newStatus ? 'promoted to' : 'removed from'} admin`,
                isAdmin: newStatus === 1
            });
        } catch (error) {
            console.error('Admin toggle error:', error);
            res.status(500).json({ error: 'Failed to update admin status' });
        }
    });

// Get single user details
router.get('/users/:id',
    authenticateJWT,
    requireAdmin,
    [
        param('id').isInt().toInt()
    ],
    validateRequest,
    async (req, res) => {
        const { id } = req.params;

        try {
            const user = await db.get(`
                SELECT id, username, email, is_admin, created_at,
                       (SELECT COUNT(*) FROM scores WHERE scores.username = users.username) as score_count
                FROM users WHERE id = ?
            `, [id]);

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json(user);
        } catch (error) {
            console.error('Admin get user error:', error);
            res.status(500).json({ error: 'Failed to fetch user' });
        }
    });

// Update user details
router.put('/users/:id',
    authenticateJWT,
    requireAdmin,
    [
        param('id').isInt().toInt(),
        body('username').optional().trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters').escape(),
        body('email').optional().isEmail().withMessage('Invalid email').normalizeEmail(),
        body('password').optional().isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    ],
    validateRequest,
    async (req, res) => {
        const { id } = req.params;
        const { username, email, password } = req.body;

        try {
            const user = await db.get('SELECT id, username FROM users WHERE id = ?', [id]);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            const updates = [];
            const params = [];

            if (username && username !== user.username) {
                // Check if new username is taken
                const existing = await db.get('SELECT id FROM users WHERE username = ? AND id != ?', [username, id]);
                if (existing) {
                    return res.status(400).json({ error: 'Username already taken' });
                }
                updates.push('username = ?');
                params.push(username);

                // Update scores to new username
                await db.run('UPDATE scores SET username = ? WHERE username = ?', [username, user.username]);
            }

            if (email !== undefined) {
                updates.push('email = ?');
                params.push(email || null);
            }

            if (password) {
                const hashedPassword = await bcrypt.hash(password, 10);
                updates.push('password = ?');
                params.push(hashedPassword);
            }

            if (updates.length === 0) {
                return res.status(400).json({ error: 'No fields to update' });
            }

            params.push(id);
            await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

            console.log(`Admin ${req.user.username} updated user ${user.username}`);
            res.json({ message: 'User updated successfully' });
        } catch (error) {
            console.error('Admin update user error:', error);
            res.status(500).json({ error: 'Failed to update user' });
        }
    });

// Reset user progress (delete all scores)
router.delete('/users/:id/progress',
    authenticateJWT,
    requireAdmin,
    [
        param('id').isInt().toInt()
    ],
    validateRequest,
    async (req, res) => {
        const { id } = req.params;

        try {
            const user = await db.get('SELECT username FROM users WHERE id = ?', [id]);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            const result = await db.run('DELETE FROM scores WHERE username = ?', [user.username]);

            console.log(`Admin ${req.user.username} reset progress for ${user.username} (${result.changes} scores deleted)`);
            res.json({
                message: 'User progress reset successfully',
                deletedScores: result.changes
            });
        } catch (error) {
            console.error('Admin reset progress error:', error);
            res.status(500).json({ error: 'Failed to reset progress' });
        }
    });

module.exports = { router, setDb };
