const request = require('supertest');
const { app } = require('../index');
const { generateTestToken } = require('./setup');

describe('Rate Limiting', () => {
    // Mock the database to avoid errors during tests if DB is needed for middleware
    // However, rate limit usually runs before DB logic (except for fetching user for login maybe?)
    // But login endpoint queries DB.
    // So we might expect 500 errors if DB is not set up, BUT rate limit should trigger regardless of DB status?
    // Actually, rate limit middleware runs BEFORE the route handler. 
    // So if we spam, we should get 429 BEFORE 500.

    // We need to verify Global Limit (100)
    // We need to verify Auth Limit (20)
    // We need to verify Score Limit (10)

    // Note: express-rate-limit stores state in memory by default.
    // Ideally we should reset limit between tests, or we use different IPs?
    // supertest requests might not simulate different IPs easily unless we set X-Forwarded-For.

    it('should limit auth requests', async () => {
        const agent = request(app);

        // Send 20 requests allowed
        const promises = [];
        for (let i = 0; i < 20; i++) {
            promises.push(agent.post('/api/login').send({ username: 'test', password: 'password' }));
        }
        await Promise.all(promises);

        // The 21st request should be blocked
        const response = await agent.post('/api/login').send({ username: 'test', password: 'password' });
        expect(response.status).toBe(429);
        expect(response.text).toContain('Too many login attempts');
    });

    it('should limit score requests', async () => {
        // We use a different agent (or fake IP) to avoid hitting the global limit if shared
        // But here we are specifically testing score limit which is strict (10).
        // If we use the same agent, it shares cookies/IP.
        // Let's manually set X-Forwarded-For to simulate different user if needed, 
        // or just rely on the fact that the previous test hit auth limit, using a different IP for this test.

        // supertest doesn't persist cookies/IP across "request(app)" instances unless using .agent().
        // But standard "request(app).post()" creates a new agent effectively? No.
        // The rate limiter uses the IP address. In tests, IP is usually ::1 or 127.0.0.1.

        // To properly test separate limits, we should spoof IP.

        const ip = '127.0.0.2';
        const token = generateTestToken('test', 1);

        const limit = 10;
        for (let i = 0; i < limit; i++) {
            await request(app)
                .post('/api/scores')
                .set('X-Forwarded-For', ip)
                .set('Authorization', `Bearer ${token}`)
                .send({ username: 'test', gameId: 'reaction', score: 100, timestamp: Date.now() });
        }

        const response = await request(app)
            .post('/api/scores')
            .set('X-Forwarded-For', ip)
            .set('Authorization', `Bearer ${token}`)
            .send({ username: 'test', gameId: 'reaction', score: 100, timestamp: Date.now() });

        expect(response.status).toBe(429);
        expect(response.text).toContain('Too many score submissions');
    });
});
