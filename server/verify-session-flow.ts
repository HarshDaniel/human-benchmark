import { redisStore } from 'cache-manager-redis-yet';
import { caching } from 'cache-manager';

async function verifySessionFlow() {
    const username = `verify_user_${Date.now()}`;
    const password = 'Password123!';
    const email = `${username}@example.com`;
    const baseUrl = 'http://localhost:3000/api';

    console.log(`--- Starting Session Caching Verification ---`);
    console.log(`Test User: ${username}`);

    // 1. Register User
    console.log(`\nRegistering user...`);
    const regRes = await fetch(`${baseUrl}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, email }),
    });
    const regData = await regRes.json();

    if (!regRes.ok) {
        throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
    }
    const token = regData.token;
    console.log('Registration successful, token received.');

    // Decode token to get userId
    const payloadPart = token.split('.')[1];
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64').toString());
    const userId = payload.sub;
    console.log(`Extracted userId from token: ${userId}`);

    const cacheKey = `user_session:${userId}`;

    // Connect to Redis to inspect
    const store = await redisStore({
        socket: { host: 'localhost', port: 6379 },
        ttl: 5000,
    });
    const cache = await caching(store);

    // 2. Clear cache to be sure
    await cache.del(cacheKey);
    console.log(`Cleared cache key: ${cacheKey}`);

    // 3. First Request to Protected Route (Should be a MISS -> DB -> Cache Set)
    console.log(`\nMaking 1st Request to /api/user/${username}...`);
    const start1 = Date.now();
    const res1 = await fetch(`${baseUrl}/user/${username}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res1.ok) {
        const err = await res1.text();
        throw new Error(`Request 1 failed: ${res1.status} ${err}`);
    }
    await res1.json();
    console.log(`1st Request took ${Date.now() - start1}ms`);

    // 4. Verify Cache Presence
    const cachedVal = await cache.get(cacheKey);
    if (cachedVal) {
        console.log('SUCCESS: Session found in Redis!');
        console.log('Cached Value:', cachedVal);
    } else {
        console.error('FAILURE: Session NOT found in Redis after 1st request.');
        process.exit(1);
    }

    // 5. Second Request (Should be a HIT)
    console.log(`\nMaking 2nd Request to /api/user/${username}...`);
    const start2 = Date.now();
    const res2 = await fetch(`${baseUrl}/user/${username}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    await res2.json();
    console.log(`2nd Request took ${Date.now() - start2}ms`);

    console.log('\n--- Verification Complete ---');
    process.exit(0);
}

verifySessionFlow().catch(err => {
    console.error(err);
    process.exit(1);
});
