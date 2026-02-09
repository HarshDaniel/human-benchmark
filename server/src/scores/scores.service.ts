import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Score } from './score.entity';
import { CacheTTL, CacheKey } from '../common/cache.constants';

export interface LeaderboardEntry {
    rank: number;
    username: string;
    score: number;
}

@Injectable()
export class ScoresService {
    constructor(
        @InjectRepository(Score)
        private scoresRepository: Repository<Score>,
        private dataSource: DataSource,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async submitScore(scoreData: Partial<Score>): Promise<Score> {
        const score = this.scoresRepository.create(scoreData);
        const savedScore = await this.scoresRepository.save(score);

        // Invalidate related caches
        if (scoreData.gameId && scoreData.username) {
            await Promise.all([
                this.cacheManager.del(CacheKey.leaderboard(scoreData.gameId)),
                this.cacheManager.del(CacheKey.userHighscores(scoreData.username)),
            ]);
        }

        return savedScore;
    }

    async getUserScores(username: string): Promise<Score[]> {
        return this.scoresRepository.find({
            where: { username },
            order: { timestamp: 'DESC' },
            take: 50,
        });
    }

    async getUserHighscores(username: string): Promise<Record<string, number>> {
        // Use SQL aggregation instead of loading all scores into memory
        const results = await this.dataSource.query(`
            SELECT
                "gameId",
                CASE
                    WHEN "gameId" IN ('memory', 'visual', 'typing', 'aim', 'chimp') THEN MAX(score)
                    ELSE MIN(score)
                END as score
            FROM scores
            WHERE username = $1
            GROUP BY "gameId"
        `, [username]);

        const highScores: Record<string, number> = {};
        results.forEach((row: any) => {
            highScores[row.gameId] = row.score;
        });

        return highScores;
    }

    async getLeaderboard(gameId: string): Promise<LeaderboardEntry[]> {
        const cacheKey = CacheKey.leaderboard(gameId);
        const cached = await this.cacheManager.get<LeaderboardEntry[]>(cacheKey);
        if (cached) {
            return cached;
        }

        // For reaction: lower times are better
        // For others: higher scores are better
        const higherIsBetter = ['memory', 'visual', 'typing', 'aim', 'chimp'].includes(gameId);
        const orderDirection = higherIsBetter ? 'DESC' : 'ASC';

        // Get best score per user for this game
        const results = await this.dataSource.query(`
            SELECT username, ${higherIsBetter ? 'MAX' : 'MIN'}(score) as score
            FROM scores
            WHERE "gameId" = $1
            GROUP BY username
            ORDER BY score ${orderDirection}
            LIMIT 10
        `, [gameId]);

        const leaderboard = results.map((row: any, index: number) => ({
            rank: index + 1,
            username: row.username,
            score: row.score,
        }));

        await this.cacheManager.set(cacheKey, leaderboard, CacheTTL.LEADERBOARD);
        return leaderboard;
    }
}
