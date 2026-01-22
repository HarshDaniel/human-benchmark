const jwt = require('jsonwebtoken');

// Use environment variable or fallback to a default secret (change in production!)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '24h'; // Token expires in 24 hours

/**
 * Generate a JWT token for a user
 * @param {Object} user - User object with id, username, and optionally is_admin
 * @returns {string} JWT token
 */
function generateToken(user) {
    const payload = {
        id: user.id,
        username: user.username,
        isAdmin: user.is_admin === 1
    };

    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object} Decoded token payload
 * @throws {Error} If token is invalid or expired
 */
function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        throw new Error('Invalid or expired token');
    }
}

module.exports = {
    generateToken,
    verifyToken,
    JWT_SECRET
};
