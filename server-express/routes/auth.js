const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const { generateToken } = require('../auth');

const router = express.Router();

// Auth rate limit
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // Limit each IP to 20 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many login attempts from this IP, please try again after 15 minutes'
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

// Register
router.post('/register',
    authLimiter,
    [
        body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters long').escape(),
        body('email').isEmail().withMessage('Invalid email address').normalizeEmail(),
        body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
            .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one symbol')
    ],
    validateRequest,
    async (req, res) => {
        const { username, email, password } = req.body;

        if (!username || username.length < 3) {
            return res.status(400).json({ error: 'Username must be at least 3 characters long' });
        }

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!password || !passwordRegex.test(password)) {
            return res.status(400).json({ error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one symbol.' });
        }
        try {
            const hashedPassword = password ? await bcrypt.hash(password, 10) : null;
            const result = await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [username, email, hashedPassword]);
            const user = { id: result.lastID, username };
            const token = generateToken(user);
            res.status(201).json({ token, username, message: 'User registered successfully' });
        } catch (error) {
            if (error.message.includes('UNIQUE constraint failed')) {
                res.status(400).json({ error: 'Username already exists' });
            } else {
                console.error('Registration error:', error);
                res.status(500).json({ error: 'Failed to register user' });
            }
        }
    });

// Login
router.post('/login',
    authLimiter,
    [
        body('username').trim().notEmpty().withMessage('Username is required').escape(),
        body('password').notEmpty().withMessage('Password is required')
    ],
    validateRequest,
    async (req, res) => {
        const { username, password } = req.body;
        try {
            const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
            if (user && password && await bcrypt.compare(password, user.password)) {
                const token = generateToken(user);
                res.json({ token, username: user.username });
            } else {
                res.status(401).json({ error: 'Invalid username or password' });
            }
        } catch (error) {
            res.status(500).json({ error: 'Login failed' });
        }
    });

module.exports = { router, setDb };
