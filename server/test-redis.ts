import { redisStore } from 'cache-manager-redis-yet';
import { caching } from 'cache-manager';

async function test() {
    try {
        console.log('Connecting to Redis...');
        const store = await redisStore({
            socket: {
                host: 'localhost',
                port: 6379,
            },
            ttl: 5000,
        });

        const cache = await caching(store);

        console.log('Setting value...');
        await cache.set('test_key', 'test_value', 1000);

        console.log('Getting value...');
        const value = await cache.get('test_key');

        console.log('Redis Connection Successful!');
        console.log('Set/Get Test:', value === 'test_value' ? 'PASSED' : 'FAILED');

        process.exit(0);
    } catch (error) {
        console.error('Redis Connection Failed:', error);
        process.exit(1);
    }
}

test();
