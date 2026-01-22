const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

/**
 * Create a fresh in-memory test database
 */
async function createTestDb() {
    const db = await open({
        filename: ':memory:',
        driver: sqlite3.Database
    });

    // Create tables
    await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      email TEXT,
      password TEXT,
      created_at INTEGER DEFAULT (strftime('%s', 'now')),
      is_admin INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS scores (
      id TEXT PRIMARY KEY,
      username TEXT,
      gameId TEXT,
      score INTEGER,
      timestamp INTEGER
    );
  `);

    return db;
}

/**
 * Clear all data from test database tables
 */
async function clearTestData(db) {
    await db.run('DELETE FROM users');
    await db.run('DELETE FROM scores');
}

/**
 * Create a test user
 */
async function createTestUser(db, username = 'testuser', email = 'test@example.com', password = 'password123') {
    await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [username, email, password]);
    return { username, email, password };
}

/**
 * Create a test score
 */
async function createTestScore(db, id, username, gameId, score, timestamp) {
    await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
        [id, username, gameId, score, timestamp]);
    return { id, username, gameId, score, timestamp };
}

/**
 * Generate a test JWT token for a given username
 */
function generateTestToken(username, id = 1) {
    const { generateToken } = require('../auth');
    return generateToken({ id, username });
}

module.exports = {
    createTestDb,
    clearTestData,
    createTestUser,
    createTestScore,
    generateTestToken
};
