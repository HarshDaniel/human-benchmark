
import { redisStore } from 'cache-manager-redis-yet';
import { caching } from 'cache-manager';

async function bootstrap() {
    try {
        console.log('Initializing cache...');
        const store = await redisStore({
            socket: {
                host: 'localhost',
                port: 6379,
            },
            ttl: 5000,
        });

        // In cache-manager v5+, we pass the store directly to caching() or use it as is?
        // Actually cache-manager-redis-yet returns a factory or store?
        // value returned by redisStore is a Store instance.
        // In v5: caching(store)

        // Let's try to use the store directly if possible or wrap it.
        // However, NestJS CacheModule uses the store factory.

        console.log('Store created.');

        const key = 'test-debug-key';
        const value = 'hello-world';

        console.log(`Setting key: ${key}`);
        await store.set(key, value, 10000); // 10s TTL

        console.log('Key set. Checking existence...');
        // Some stores need get to be awaited
        const result = await store.get(key);
        console.log(`Get result: ${result}`);

        if (result === value) {
            console.log('SUCCESS: Redis cache is working.');
        } else {
            console.log('FAILURE: Retrieved value does not match.');
        }

        process.exit(0);
    } catch (error) {
        console.error('ERROR:', error);
        process.exit(1);
    }
}

bootstrap();
