const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, param, validationResult } = require('express-validator');
const { authenticateJWT } = require('../middleware');

const router = express.Router();

// Score rate limit
const scoreLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // Limit each IP to 10 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many score submissions from this IP, please try again after a minute'
});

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

// Get user scores
router.get('/:username',
    authenticateJWT,
    [
        param('username').trim().escape()
    ],
    validateRequest,
    async (req, res) => {
        const { username } = req.params;

        // Verify user can only access their own scores
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            const scores = await db.all('SELECT * FROM scores WHERE username = ? ORDER BY timestamp DESC LIMIT 50', [username]);
            res.json(scores);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch scores' });
        }
    });

// Submit score
router.post('/',
    authenticateJWT,
    scoreLimiter,
    [
        body('username').trim().notEmpty().withMessage('Username is required').escape(),
        body('gameId').trim().notEmpty().withMessage('Game ID is required').escape(),
        body('score').isNumeric().withMessage('Score must be a number'),
        body('timestamp').optional().isNumeric().withMessage('Invalid timestamp')
    ],
    validateRequest,
    async (req, res) => {
        const { id, username, gameId, score, timestamp } = req.body;

        // Verify user can only submit scores for themselves
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)', [id, username, gameId, score, timestamp]);
            res.status(201).json({ message: 'Score saved successfully' });
        } catch (error) {
            res.status(500).json({ error: 'Failed to save score' });
        }
    });

module.exports = { router, setDb };
