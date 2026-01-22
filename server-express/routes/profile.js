const express = require('express');
const bcrypt = require('bcryptjs');
const { body, param, validationResult } = require('express-validator');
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

// Get user profile
router.get('/:username',
    authenticateJWT,
    [
        param('username').trim().escape()
    ],
    validateRequest,
    async (req, res) => {
        const { username } = req.params;
        console.log('Fetching profile for username:', username);

        // Verify user can only access their own profile
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            const user = await db.get('SELECT username, email, created_at FROM users WHERE username = ?', [username]);
            console.log('User data from DB:', user);
            if (user) {
                res.json(user);
            } else {
                console.log('User not found');
                res.status(404).json({ error: 'User not found' });
            }
        } catch (error) {
            console.error('Profile fetch error:', error);
            res.status(500).json({ error: 'Failed to fetch user profile' });
        }
    });

// Update user profile (email)
router.put('/:username',
    authenticateJWT,
    [
        param('username').trim().escape(),
        body('email').isEmail().withMessage('Invalid email address').normalizeEmail()
    ],
    validateRequest,
    async (req, res) => {
        const { username } = req.params;
        const { email } = req.body;

        // Verify user can only update their own profile
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            await db.run('UPDATE users SET email = ? WHERE username = ?', [email, username]);
            res.json({ message: 'Profile updated successfully' });
        } catch (error) {
            res.status(500).json({ error: 'Failed to update profile' });
        }
    });

// Change password
router.put('/:username/password',
    authenticateJWT,
    [
        param('username').trim().escape(),
        body('currentPassword').notEmpty().withMessage('Current password is required'),
        body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
            .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one symbol')
    ],
    validateRequest,
    async (req, res) => {
        const { username } = req.params;
        const { currentPassword, newPassword } = req.body;
        console.log('Password change request for:', username);

        // Verify user can only update their own password
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            // Get user with current password hash
            const user = await db.get('SELECT password FROM users WHERE username = ?', [username]);

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Verify current password
            const isValidPassword = await bcrypt.compare(currentPassword, user.password);
            if (!isValidPassword) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }

            // Hash new password
            const hashedPassword = await bcrypt.hash(newPassword, 10);

            // Update password
            await db.run('UPDATE users SET password = ? WHERE username = ?', [hashedPassword, username]);

            console.log('Password updated successfully for:', username);
            res.json({ message: 'Password updated successfully' });
        } catch (error) {
            console.error('Password update error:', error);
            res.status(500).json({ error: 'Failed to update password' });
        }
    });

// Delete account
router.delete('/:username',
    authenticateJWT,
    [
        param('username').trim().escape(),
        body('password').notEmpty().withMessage('Password is required for account deletion')
    ],
    validateRequest,
    async (req, res) => {
        const { username } = req.params;
        const { password } = req.body;
        console.log('Account deletion request for:', username);

        // Verify user can only delete their own account
        if (req.user.username !== username) {
            return res.status(403).json({ error: 'Access denied' });
        }

        try {
            // Get user and verify password
            const user = await db.get('SELECT id, password FROM users WHERE username = ?', [username]);

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Verify password
            const isValidPassword = await bcrypt.compare(password, user.password);
            if (!isValidPassword) {
                return res.status(401).json({ error: 'Incorrect password' });
            }

            // Delete user's scores first (foreign key consideration)
            await db.run('DELETE FROM scores WHERE username = ?', [username]);

            // Delete user account
            await db.run('DELETE FROM users WHERE username = ?', [username]);

            console.log('Account deleted successfully for:', username);
            res.json({ message: 'Account deleted successfully' });
        } catch (error) {
            console.error('Account deletion error:', error);
            res.status(500).json({ error: 'Failed to delete account' });
        }
    });

module.exports = { router, setDb };
