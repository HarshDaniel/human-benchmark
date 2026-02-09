const passport = require('passport');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const jwt = require('jsonwebtoken');
const { query } = require('./db');
const { cacheGet, cacheSet } = require('./redis');
const { CacheTTL, CacheKey } = require('./cache-keys');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is not set. Cannot start application.');
}

passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: JWT_SECRET,
    },
    async (payload, done) => {
      try {
        const userId = payload.sub;
        const cacheKey = CacheKey.userSession(userId);

        // Check cache
        const cached = await cacheGet(cacheKey);
        if (cached) {
          return done(null, cached);
        }

        // Fetch from DB
        const rows = await query('SELECT id, username, email, created_at, is_admin FROM users WHERE id = $1', [userId]);
        if (!rows.length) {
          return done(null, false);
        }

        const user = {
          id: rows[0].id,
          username: rows[0].username,
          email: rows[0].email,
          createdAt: rows[0].created_at,
          isAdmin: rows[0].is_admin,
        };

        // Cache the result
        await cacheSet(cacheKey, user, CacheTTL.USER_SESSION);

        return done(null, user);
      } catch (err) {
        return done(err, false);
      }
    },
  ),
);

function authenticate(req, res, next) {
  passport.authenticate('jwt', { session: false }, (err, user) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ message: 'Unauthorized' });
    req.user = user;
    next();
  })(req, res, next);
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '15h' });
}

module.exports = { passport, authenticate, signToken };
