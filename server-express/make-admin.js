#!/usr/bin/env node
/**
 * CLI script to promote a user to admin
 * Usage: node make-admin.js <username>
 */

const { setupDb } = require('./database');

async function makeAdmin(username) {
    if (!username) {
        console.error('Usage: node make-admin.js <username>');
        process.exit(1);
    }

    try {
        const db = await setupDb();

        // Check if user exists
        const user = await db.get('SELECT id, username, is_admin FROM users WHERE username = ?', [username]);

        if (!user) {
            console.error(`Error: User "${username}" not found`);
            await db.close();
            process.exit(1);
        }

        if (user.is_admin) {
            console.log(`User "${username}" is already an admin`);
            await db.close();
            process.exit(0);
        }

        // Promote to admin
        await db.run('UPDATE users SET is_admin = 1 WHERE username = ?', [username]);

        console.log(`✓ User "${username}" has been promoted to admin`);
        await db.close();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

// Get username from command line arguments
const username = process.argv[2];
makeAdmin(username);
