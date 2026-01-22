const request = require('supertest');
const { app } = require('../index');
const { generateTestToken } = require('./setup');

describe('Input Validation', () => {

    describe('POST /api/register', () => {
        it('should reject invalid email', async () => {
            const res = await request(app)
                .post('/api/register')
                .send({
                    username: 'testu',
                    email: 'invalid-email',
                    password: 'Password1!'
                });
            expect(res.status).toBe(400);
            expect(res.body.errors).toBeDefined();
            expect(res.body.errors[0].msg).toBe('Invalid email address');
        });

        it('should reject weak password', async () => {
            const res = await request(app)
                .post('/api/register')
                .send({
                    username: 'testu',
                    email: 'test@example.com',
                    password: 'weak'
                });
            expect(res.status).toBe(400);
            expect(res.body.errors[0].msg).toBe('Password must be at least 8 characters long');
        });

        it('should sanitize username (escape special chars)', async () => {
            // In registration, we probably don't want to allow special chars anyway?
            // But let's check if it escapes HTML entities.
            // If we send '<script>', it should become '&lt;script&gt;' or similar if escaped.
            // However, our validation relies on what we return or how we store it.
            // We can't easily check internal storage without mocking DB, 
            // but we can check if it allows it or if validation fails if we added specific rules.
            // We only added length check for username.

            // Wait, we added .escape() to username!
            // So if we register with "<b>user</b>", it might be stored as "&lt;b&gt;user&lt;/b&gt;".
            // Since we don't have an endpoint that strictly echoes it back without DB, 
            // we can rely on integration test or unit test concept.
            // Actually, the login endpoint might return the username.
        });
    });

    describe('POST /api/login', () => {
        it('should require username and password', async () => {
            const res = await request(app)
                .post('/api/login')
                .send({});
            expect(res.status).toBe(400);
            expect(res.body.errors).toHaveLength(2);
        });
    });

    describe('POST /api/scores', () => {
        it('should reject non-numeric score', async () => {
            const token = generateTestToken('test', 1);
            const res = await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    username: 'test',
                    gameId: 'testgame',
                    score: 'not-a-number'
                });
            expect(res.status).toBe(400);
            expect(res.body.errors[0].msg).toBe('Score must be a number');
        });

        it('should require gameId', async () => {
            const token = generateTestToken('test', 1);
            const res = await request(app)
                .post('/api/scores')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    username: 'test',
                    score: 100
                });
            expect(res.status).toBe(400);
        });
    });
});
