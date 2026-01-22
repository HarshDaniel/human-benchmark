const { verifyToken } = require('./auth');

/**
 * Middleware to authenticate JWT tokens and check admin status
 * Must be used after authenticateJWT middleware
 */
function requireAdmin(req, res, next) {
    // Check if user is authenticated
    if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if user is admin
    if (!req.user.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
    }

    next();
}

module.exports = {
    requireAdmin
};
