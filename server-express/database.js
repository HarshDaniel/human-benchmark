const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

async function setupDb() {
    const db = await open({
        filename: path.join(__dirname, 'database.sqlite'),
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            email TEXT,
            password TEXT,
            created_at INTEGER DEFAULT (strftime('%s', 'now'))
        );

        CREATE TABLE IF NOT EXISTS scores (
            id TEXT PRIMARY KEY,
            username TEXT,
            gameId TEXT,
            score INTEGER,
            timestamp INTEGER
        );
    `);

    // Migration: Add created_at column if it doesn't exist
    try {
        await db.exec(`
            ALTER TABLE users ADD COLUMN created_at INTEGER DEFAULT (strftime('%s', 'now'));
        `);
        console.log('Added created_at column to users table');
    } catch (error) {
        // Column already exists, ignore error
    }

    // Migration: Add is_admin column if it doesn't exist
    try {
        await db.exec(`
            ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0;
        `);
        console.log('Added is_admin column to users table');
    } catch (error) {
        // Column already exists, ignore error
    }

    return db;
}

module.exports = { setupDb };
