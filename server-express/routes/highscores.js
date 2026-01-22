const express = require('express');
const { param, validationResult } = require('express-validator');
const { authenticateJWT } = require('../middleware');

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

// Get user high scores
router.get('/:username',
    authenticateJWT,
    [
        param('username').trim().escape()
    ],
    validateRequest,
    async (req, res) => {
        const { username } = req.params;

        // Verify user can only access their own high scores
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            const scores = await db.all('SELECT * FROM scores WHERE username = ?', [username]);
            const highScores = {};

            scores.forEach(s => {
                // For memory, visual, typing, and aim: higher scores are better
                // For reaction: lower times (ms) are better
                const higherIsBetter = ['memory', 'visual', 'typing', 'aim'].includes(s.gameId);
                if (!highScores[s.gameId] || (higherIsBetter ? s.score > highScores[s.gameId] : s.score < highScores[s.gameId])) {
                    highScores[s.gameId] = s.score;
                }
            });

            res.json(highScores);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch high scores' });
        }
    });

module.exports = { router, setDb };
