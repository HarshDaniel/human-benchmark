const { createTestDb } = require('./setup');

describe('Database Module', () => {
    let db;

    beforeEach(async () => {
        db = await createTestDb();
    });

    afterEach(async () => {
        if (db) {
            await db.close();
        }
    });

    it('should create users table', async () => {
        // Try to insert a user
        await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            ['testuser', 'test@example.com', 'password']);

        const user = await db.get('SELECT * FROM users WHERE username = ?', ['testuser']);
        expect(user).toBeDefined();
        expect(user.username).toBe('testuser');
        expect(user.email).toBe('test@example.com');
    });

    it('should create scores table', async () => {

        // Try to insert a score
        await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['test-id', 'testuser', 'reaction', 250, Date.now()]);

        const score = await db.get('SELECT * FROM scores WHERE id = ?', ['test-id']);
        expect(score).toBeDefined();
        expect(score.username).toBe('testuser');
        expect(score.gameId).toBe('reaction');
        expect(score.score).toBe(250);
    });

    it('should enforce unique username constraint', async () => {

        await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            ['testuser', 'test@example.com', 'password']);

        // Try to insert duplicate username
        await expect(
            db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['testuser', 'other@example.com', 'password'])
        ).rejects.toThrow();
    });

    it('should enforce unique score ID constraint', async () => {

        await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['duplicate-id', 'testuser', 'reaction', 250, Date.now()]);

        // Try to insert duplicate ID
        await expect(
            db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['duplicate-id', 'testuser', 'memory', 5, Date.now()])
        ).rejects.toThrow();
    });

    it('should allow multiple scores for the same user', async () => {

        await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['score1', 'testuser', 'reaction', 250, Date.now()]);
        await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['score2', 'testuser', 'memory', 5, Date.now()]);

        const scores = await db.all('SELECT * FROM scores WHERE username = ?', ['testuser']);
        expect(scores).toHaveLength(2);
    });

    it('should persist data across queries', async () => {

        // Insert data
        await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            ['testuser', 'test@example.com', 'password']);

        // Query data
        const user1 = await db.get('SELECT * FROM users WHERE username = ?', ['testuser']);
        expect(user1).toBeDefined();

        // Query again
        const user2 = await db.get('SELECT * FROM users WHERE username = ?', ['testuser']);
        expect(user2).toBeDefined();
        expect(user2.username).toBe(user1.username);
    });
});
