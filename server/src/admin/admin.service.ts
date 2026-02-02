import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { User } from '../users/user.entity';
import { Score } from '../scores/score.entity';
import { CacheKey } from '../common/cache.constants';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminService {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
        @InjectRepository(Score)
        private scoresRepository: Repository<Score>,
        private dataSource: DataSource,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async getStats() {
        const q = (sql: string, params: any[] = []) => this.dataSource.query(sql, params);

        const userCount = await q('SELECT COUNT(*) as count FROM users');
        const scoreCount = await q('SELECT COUNT(*) as count FROM scores');
        const adminCount = await q('SELECT COUNT(*) as count FROM users WHERE is_admin = 1');

        const gameStats = await q(`
            SELECT "gameId", 
                   COUNT(*) as plays, 
                   AVG(score) as "avgScore",
                   MIN(score) as "minScore",
                   MAX(score) as "maxScore"
            FROM scores 
            GROUP BY "gameId"
        `);

        const recentUsers = await q(`
            SELECT username, created_at 
            FROM users 
            ORDER BY created_at DESC 
            LIMIT 5
        `);

        const sevenDaysAgo = Math.floor(Date.now() / 1000) - (7 * 24 * 60 * 60);

        const dailyRegistrations = await q(`
            SELECT TO_CHAR(to_timestamp(created_at), 'YYYY-MM-DD') as date, COUNT(*)::int as count
            FROM users
            WHERE created_at >= $1
            GROUP BY TO_CHAR(to_timestamp(created_at), 'YYYY-MM-DD')
            ORDER BY date ASC
        `, [sevenDaysAgo]);

        const dailyScores = await q(`
            SELECT TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD') as date, COUNT(*)::int as count
            FROM scores
            WHERE timestamp >= $1
            GROUP BY TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD')
            ORDER BY date ASC
        `, [sevenDaysAgo * 1000]);

        const gamePopularity = await q(`
            SELECT "gameId", COUNT(*)::int as count
            FROM scores
            GROUP BY "gameId"
            ORDER BY count DESC
        `);

        const topPerformers = await q(`
            SELECT DISTINCT ON (s."gameId") s."gameId", s.username, s.score
            FROM scores s
            INNER JOIN (
                SELECT "gameId", 
                       CASE WHEN "gameId" = 'reaction' THEN MIN(score) ELSE MAX(score) END as bestScore
                FROM scores
                GROUP BY "gameId"
            ) best ON s."gameId" = best."gameId" AND s.score = best.bestScore
        `);

        const scoresTrend = await q(`
            SELECT 
                TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD') as date,
                "gameId",
                AVG(score) as "avgScore",
                COUNT(*)::int as count
            FROM scores
            WHERE timestamp >= $1
            GROUP BY TO_CHAR(to_timestamp(timestamp / 1000.0), 'YYYY-MM-DD'), "gameId"
            ORDER BY date ASC
        `, [sevenDaysAgo * 1000]);

        return {
            users: userCount[0].count,
            scores: scoreCount[0].count,
            admins: adminCount[0].count,
            gameStats,
            recentUsers,
            dailyRegistrations,
            dailyScores,
            gamePopularity,
            topPerformers,
            scoresTrend,
        };
    }

    async getUsers(page: number, limit: number, search: string) {
        const offset = (page - 1) * limit;
        const q = (sql: string, params: any[] = []) => this.dataSource.query(sql, params);

        let users, total;
        if (search) {
            users = await q(`
                SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
                       COALESCE(s.score_count, 0) as score_count
                FROM users u
                LEFT JOIN (
                    SELECT username, COUNT(*)::int as score_count
                    FROM scores
                    GROUP BY username
                ) s ON u.username = s.username
                WHERE u.username LIKE $1 OR u.email LIKE $2
                ORDER BY u.created_at DESC
                LIMIT $3 OFFSET $4
            `, [`%${search}%`, `%${search}%`, limit, offset]);
            total = await q(`
                SELECT COUNT(*) as count FROM users
                WHERE username LIKE $1 OR email LIKE $2
            `, [`%${search}%`, `%${search}%`]);
        } else {
            users = await q(`
                SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
                       COALESCE(s.score_count, 0) as score_count
                FROM users u
                LEFT JOIN (
                    SELECT username, COUNT(*)::int as score_count
                    FROM scores
                    GROUP BY username
                ) s ON u.username = s.username
                ORDER BY u.created_at DESC
                LIMIT $1 OFFSET $2
            `, [limit, offset]);
            total = await q('SELECT COUNT(*) as count FROM users');
        }

        return {
            users,
            pagination: {
                page,
                limit,
                total: total[0].count,
                pages: Math.ceil(total[0].count / limit),
            },
        };
    }

    async getUserById(id: number) {
        const q = (sql: string, params: any[] = []) => this.dataSource.query(sql, params);
        const result = await q(`
            SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
                   COALESCE(s.score_count, 0) as score_count
            FROM users u
            LEFT JOIN (
                SELECT username, COUNT(*)::int as score_count
                FROM scores
                GROUP BY username
            ) s ON u.username = s.username
            WHERE u.id = $1
        `, [id]);
        return result[0] || null;
    }

    async createUser(data: any): Promise<User> {
        const hashedPassword = await bcrypt.hash(data.password, 10);
        const user = this.usersRepository.create({
            ...data,
            password: hashedPassword,
            isAdmin: data.isAdmin ? 1 : 0,
        });
        return await this.usersRepository.save(user) as unknown as User;
    }

    async updateUser(id: number, data: { username?: string; email?: string; password?: string }) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) throw new Error('User not found');

        const oldUsername = user.username;

        // Check if new username is taken
        if (data.username && data.username !== user.username) {
            const existing = await this.usersRepository.findOne({
                where: { username: data.username },
            });
            if (existing) throw new Error('Username already taken');

            // Update scores to new username
            await this.dataSource.query('UPDATE scores SET username = $1 WHERE username = $2', [
                data.username,
                user.username,
            ]);
            user.username = data.username;

            // Invalidate cache for old and new username
            await Promise.all([
                this.cacheManager.del(CacheKey.userHighscores(oldUsername)),
                this.cacheManager.del(CacheKey.userHighscores(data.username)),
            ]);
        }

        if (data.email !== undefined) {
            user.email = data.email ?? '';
        }

        if (data.password) {
            user.password = await bcrypt.hash(data.password, 10);
        }

        const updatedUser = await this.usersRepository.save(user);

        // Invalidate user session cache
        await this.cacheManager.del(CacheKey.userSession(id));

        return updatedUser;
    }

    async deleteUser(id: number) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) throw new Error('User not found');

        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            await queryRunner.manager.delete(Score, { username: user.username });
            await queryRunner.manager.delete(User, { id });
            await queryRunner.commitTransaction();

            // Invalidate all caches related to this user
            await Promise.all([
                this.cacheManager.del(CacheKey.userSession(id)),
                this.cacheManager.del(CacheKey.userHighscores(user.username)),
            ]);

            return user;
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async toggleAdmin(id: number) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) throw new Error('User not found');
        user.isAdmin = user.isAdmin ? 0 : 1;
        const updatedUser = await this.usersRepository.save(user);

        // Invalidate user session cache so admin status updates immediately
        await this.cacheManager.del(CacheKey.userSession(id));

        return updatedUser;
    }

    async resetUserProgress(id: number) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) throw new Error('User not found');

        const result = await this.scoresRepository.delete({ username: user.username });

        // Invalidate user's high scores cache
        await this.cacheManager.del(CacheKey.userHighscores(user.username));

        return { deletedCount: result.affected || 0 };
    }
}
