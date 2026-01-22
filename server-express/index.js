require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { setupDb } = require('./database');
const rateLimit = require('express-rate-limit');

// Import route modules
const { router: authRouter, setDb: setAuthDb } = require('./routes/auth');
const { router: profileRouter, setDb: setProfileDb } = require('./routes/profile');
const { router: scoresRouter, setDb: setScoresDb } = require('./routes/scores');
const { router: highscoresRouter, setDb: setHighscoresDb } = require('./routes/highscores');
const { router: adminRouter, setDb: setAdminDb } = require('./routes/admin');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.set('trust proxy', 1); // Trust first proxy (for rate limiting behind proxy/load balancer)

// Global rate limit
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(globalLimiter);

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

let db;

// Mount routes
app.use('/api', authRouter);
app.use('/api/user', profileRouter);
app.use('/api/scores', scoresRouter);
app.use('/api/highscores', highscoresRouter);
app.use('/api/admin', adminRouter);

// Serve admin dashboard static files
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// Initialize database and start server
async function startServer() {
    try {
        db = await setupDb();
        console.log('Database initialized');

        // Set database for all route modules
        setAuthDb(db);
        setProfileDb(db);
        setScoresDb(db);
        setHighscoresDb(db);
        setAdminDb(db);

        app.listen(port, '0.0.0.0', () => {
            console.log(`Server running at http://0.0.0.0:${port}`);
            console.log(`Admin dashboard at http://0.0.0.0:${port}/admin`);
            console.log(`Access from network at http://192.168.1.11:${port}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}


if (require.main === module) {
    startServer();
}

function setDb(database) {
    db = database;
    setAuthDb(database);
    setProfileDb(database);
    setScoresDb(database);
    setHighscoresDb(database);
    setAdminDb(database);
}

module.exports = { app, setDb };
