const request = require('supertest');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createTestDb, clearTestData, createTestUser, createTestScore, generateTestToken } = require('./setup');

const { app, setDb } = require('../index');

// No longer need createTestApp function

describe('Score Endpoints', () => {
    let db;

    beforeAll(async () => {
        db = await createTestDb();
    });

    beforeEach(async () => {
        await clearTestData(db);
        setDb(db); // Inject the test database
        // Create a test user for score tests
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash('password123', 10);
        await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            ['testuser', 'test@example.com', hashedPassword]);
    });

    afterAll(async () => {
        await db.close();
    });

    describe('GET /api/scores/:username', () => {
        it('should return all scores for a user', async () => {
            // Create test scores
            await createTestScore(db, 'score1', 'testuser', 'reaction', 250, Date.now());
            await createTestScore(db, 'score2', 'testuser', 'memory', 5, Date.now() + 1000);
            await createTestScore(db, 'score3', 'testuser', 'aim', 75, Date.now() + 2000);

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/scores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(3);
            expect(response.body[0].gameId).toBe('aim'); // Most recent first
            expect(response.body[1].gameId).toBe('memory');
            expect(response.body[2].gameId).toBe('reaction');
        });

        it('should return empty array for user with no scores', async () => {
            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/scores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        });

        it('should limit results to 50 most recent scores', async () => {
            // Create 60 test scores
            for (let i = 0; i < 60; i++) {
                await createTestScore(db, `score${i}`, 'testuser', 'reaction', 200 + i, Date.now() + i);
            }

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/scores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(50);
            // Verify they are the most recent ones (highest timestamps)
            expect(response.body[0].score).toBe(259); // Most recent
            expect(response.body[49].score).toBe(210); // 50th most recent
        });

        it('should only return scores for the specified user', async () => {
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash('password', 10);
            await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['otheruser', 'other@example.com', hashedPassword]);
            await createTestScore(db, 'score1', 'testuser', 'reaction', 250, Date.now());
            await createTestScore(db, 'score2', 'otheruser', 'reaction', 300, Date.now());

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/scores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(1);
            expect(response.body[0].username).toBe('testuser');
        });

        it('should return 401 without token', async () => {
            const response = await request(app)
                .get('/api/scores/testuser');

            expect(response.status).toBe(401);
        });
    });

    describe('GET /api/highscores/:username', () => {
        it('should return highest scores for games where higher is better', async () => {
            // Memory game - higher is better
            await createTestScore(db, 'score1', 'testuser', 'memory', 5, Date.now());
            await createTestScore(db, 'score2', 'testuser', 'memory', 8, Date.now() + 1000);
            await createTestScore(db, 'score3', 'testuser', 'memory', 6, Date.now() + 2000);

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/highscores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.memory).toBe(8); // Highest score
        });

        it('should return lowest scores for games where lower is better', async () => {
            // Reaction game - lower is better
            await createTestScore(db, 'score1', 'testuser', 'reaction', 300, Date.now());
            await createTestScore(db, 'score2', 'testuser', 'reaction', 250, Date.now() + 1000);
            await createTestScore(db, 'score3', 'testuser', 'reaction', 275, Date.now() + 2000);

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/highscores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.reaction).toBe(250); // Lowest score
        });

        it('should handle multiple game types correctly', async () => {
            // Memory - higher is better
            await createTestScore(db, 'score1', 'testuser', 'memory', 5, Date.now());
            await createTestScore(db, 'score2', 'testuser', 'memory', 8, Date.now() + 1000);

            // Reaction - lower is better
            await createTestScore(db, 'score3', 'testuser', 'reaction', 300, Date.now());
            await createTestScore(db, 'score4', 'testuser', 'reaction', 250, Date.now() + 1000);

            // Aim - higher is better
            await createTestScore(db, 'score5', 'testuser', 'aim', 70, Date.now());
            await createTestScore(db, 'score6', 'testuser', 'aim', 85, Date.now() + 1000);

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/highscores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                memory: 8,
                reaction: 250,
                aim: 85
            });
        });

        it('should return empty object for user with no scores', async () => {
            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .get('/api/highscores/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({});
        });
    });

    describe('POST /api/scores', () => {
        it('should save a new score successfully', async () => {
            const scoreData = {
                id: 'test-score-1',
                username: 'testuser',
                gameId: 'reaction',
                score: 250,
                timestamp: Date.now()
            };

            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send(scoreData);

            expect(response.status).toBe(201);
            expect(response.body).toEqual({ message: 'Score saved successfully' });

            // Verify score was saved
            const savedScore = await db.get('SELECT * FROM scores WHERE id = ?', ['test-score-1']);
            expect(savedScore).toBeDefined();
            expect(savedScore.username).toBe('testuser');
            expect(savedScore.gameId).toBe('reaction');
            expect(savedScore.score).toBe(250);
        });

        it('should handle duplicate score IDs', async () => {
            const scoreData = {
                id: 'duplicate-id',
                username: 'testuser',
                gameId: 'reaction',
                score: 250,
                timestamp: Date.now()
            };

            const token = generateTestToken('testuser', 1);

            // Insert first score
            await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send(scoreData);

            // Try to insert duplicate
            const response = await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send(scoreData);

            expect(response.status).toBe(500);
            expect(response.body).toEqual({ error: 'Failed to save score' });
        });

        it('should handle missing fields', async () => {
            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    id: 'incomplete-score',
                    username: 'testuser'
                    // Missing gameId, score, timestamp
                });

            expect(response.status).toBe(400); // Expect 400 due to validation
        });

        it('should save scores for different game types', async () => {
            const gameTypes = ['reaction', 'memory', 'visual', 'aim'];
            const token = generateTestToken('testuser', 1);

            for (let i = 0; i < gameTypes.length; i++) {
                const response = await request(app)
                    .post('/api/scores')
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        id: `score-${i}`,
                        username: 'testuser',
                        gameId: gameTypes[i],
                        score: 100 + i,
                        timestamp: Date.now() + i
                    });

                expect(response.status).toBe(201);
            }

            // Verify all scores were saved
            const allScores = await db.all('SELECT * FROM scores WHERE username = ?', ['testuser']);
            expect(allScores).toHaveLength(4);
        });

        it('should return 401 without token', async () => {
            const response = await request(app)
                .post('/api/scores')
                .send({
                    id: 'test-score',
                    username: 'testuser',
                    gameId: 'reaction',
                    score: 250,
                    timestamp: Date.now()
                });

            expect(response.status).toBe(401);
        });

        it('should return 403 when submitting score for another user', async () => {
            const token = generateTestToken('testuser', 1);
            const response = await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    id: 'test-score',
                    username: 'otheruser', // Trying to submit as different user
                    gameId: 'reaction',
                    score: 250,
                    timestamp: Date.now()
                });

            expect(response.status).toBe(403);
            expect(response.body).toEqual({ error: 'Access denied' });
        });
    });
});
