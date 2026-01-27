import { redisStore } from 'cache-manager-redis-yet';
import { caching } from 'cache-manager';

async function verifyCaching() {
    const gameId = 'verification_test_game';
    const cacheKey = `leaderboard:${gameId}`;
    const endpoint = `http://localhost:3000/api/leaderboard/${gameId}`;

    console.log('--- Starting Caching Verification ---');

    // 1. Connect to Redis directly to verify state
    // We use the same config as the app
    const store = await redisStore({
        socket: {
            host: 'localhost',
            port: 6379,
        },
        ttl: 5000,
    });
    const cache = await caching(store);

    try {
        // 2. Clear any existing cache for this key
        await cache.del(cacheKey);
        console.log(`Cleared cache for key: ${cacheKey}`);

        // 3. First Request (Expect Cache MISS logic in server, triggering DB query)
        console.log(`\nMaking 1st Request to ${endpoint}...`);
        const start1 = Date.now();
        const res1 = await fetch(endpoint);
        await res1.json();
        const duration1 = Date.now() - start1;
        console.log(`1st Request took ${duration1}ms`);

        if (!res1.ok) {
            throw new Error(`Request failed with status ${res1.status}`);
        }

        // 4. Verify Key exists in Redis
        console.log(`Checking Redis for key: ${cacheKey}...`);
        const cachedValue = await cache.get(cacheKey);

        if (cachedValue) {
            console.log('SUCCESS: Key found in Redis!');
        } else {
            console.error('FAILURE: Key NOT found in Redis after 1st request.');
            process.exit(1);
        }

        // 5. Second Request (Expect Cache HIT)
        console.log(`\nMaking 2nd Request to ${endpoint}...`);
        const start2 = Date.now();
        const res2 = await fetch(endpoint);
        await res2.json();
        const duration2 = Date.now() - start2;
        console.log(`2nd Request took ${duration2}ms`);

        console.log('\n--- Verification Complete: Caching is working ---');
        process.exit(0);

    } catch (error) {
        console.error('Verification Failed:', error);
        process.exit(1);
    }
}

verifyCaching();
