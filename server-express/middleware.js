const { verifyToken } = require('./auth');

/**
 * Middleware to authenticate JWT tokens
 * Extracts token from Authorization header (Bearer token format)
 * and verifies it. Attaches decoded user to req.user
 */
function authenticateJWT(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ error: 'No token provided' });
    }

    // Extract token from "Bearer <token>" format
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return res.status(401).json({ error: 'Invalid token format. Use: Bearer <token>' });
    }

    const token = parts[1];

    try {
        const decoded = verifyToken(token);
        req.user = decoded; // Attach user info to request
        next();
    } catch (error) {
        return res.status(401).json({ error: error.message });
    }
}

module.exports = {
    authenticateJWT
};
