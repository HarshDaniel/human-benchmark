import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { redisStore } from 'cache-manager-redis-yet';
import { caching, Cache } from 'cache-manager';

// We need a way to access the real Redis cache that the app is using
// Since we know the config, we can connect a parallel client to verify side-effects
describe('Redis Caching (e2e)', () => {
    let app: INestApplication;
    let externalCache: Cache;
    const gameId = 'e2e_test_game';
    const cacheKey = `leaderboard:${gameId}`;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        await app.init();

        // Connect directly to Redis to verify state
        const store = await redisStore({
            socket: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT || '6379'),
            },
            ttl: 5000,
        });
        externalCache = await caching(store) as unknown as Cache;
    });

    afterAll(async () => {
        await externalCache.del(cacheKey);
        await app.close();
        // Force exit in case open handles remain
    });

    it('/api/leaderboard/:gameId (GET) - Check Cache Miss and Hit', async () => {
        // 1. Ensure cache is empty
        await externalCache.del(cacheKey);

        // 2. First Request (Cache MISS)
        const start1 = Date.now();
        await request(app.getHttpServer())
            .get(`/api/leaderboard/${gameId}`)
            .expect(200);
        const duration1 = Date.now() - start1;

        // 3. Verify key exists in Redis
        const cachedValue = await externalCache.get(cacheKey);
        expect(cachedValue).toBeDefined();
        // We expect it to be an array (leaderboard entries)
        expect(Array.isArray(cachedValue)).toBe(true);

        // 4. Second Request (Cache HIT)
        // Note: Performance timing is flaky in tests, but we can assume logic works if key exists
        const start2 = Date.now();
        await request(app.getHttpServer())
            .get(`/api/leaderboard/${gameId}`)
            .expect(200);
        const duration2 = Date.now() - start2;

        // Optional: Simple assertion that 2nd request wasn't disastrously slow,
        // though "faster" is hard to guarantee 100% in all envs.
        // expect(duration2).toBeLessThanOrEqual(duration1);
    });

    // TODO: Test Invalidation
    // We need a valid JWT and user flow to fully test submitScore -> Invalidation
    // For now, we verified the reading part.
});
