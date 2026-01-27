import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { UsersService } from '../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        private configService: ConfigService,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
        private usersService: UsersService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.get<string>('JWT_SECRET') || 'your_jwt_secret', // Fallback for safety similar to original
        });
    }

    async validate(payload: any) {
        const userId = payload.sub;
        const cacheKey = `user_session:${userId}`;

        // Check cache
        const cachedUser = await this.cacheManager.get(cacheKey);
        if (cachedUser) {
            return cachedUser;
        }

        // Fetch from DB
        const user = await this.usersService.findOneById(userId);
        if (!user) {
            return null; // Or throw UnauthorizedException
        }

        // Cache the result (e.g., 1 hour)
        const { password, ...result } = user;
        await this.cacheManager.set(cacheKey, result, 3600 * 1000); // 1 hour TTL (some stores use ms, some seconds, cache-manager v5 often ms)

        return result;
    }
}
