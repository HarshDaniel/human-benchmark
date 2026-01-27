import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Score } from './score.entity';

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
        await this.cacheManager.del(`leaderboard:${scoreData.gameId}`);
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
        const scores = await this.scoresRepository.find({ where: { username } });
        const highScores: Record<string, number> = {};

        scores.forEach(s => {
            // For memory, visual, typing, and aim: higher scores are better
            // For reaction: lower times (ms) are better
            const higherIsBetter = ['memory', 'visual', 'typing', 'aim'].includes(s.gameId);

            if (highScores[s.gameId] === undefined) {
                highScores[s.gameId] = s.score;
            } else {
                if (higherIsBetter) {
                    if (s.score > highScores[s.gameId]) highScores[s.gameId] = s.score;
                } else {
                    // Lower is better (reaction)
                    if (s.score < highScores[s.gameId]) highScores[s.gameId] = s.score;
                }
            }
        });
        return highScores;
    }

    async getLeaderboard(gameId: string): Promise<LeaderboardEntry[]> {
        const cacheKey = `leaderboard:${gameId}`;
        const cached = await this.cacheManager.get<LeaderboardEntry[]>(cacheKey);
        if (cached) {
            console.log(`Cache HIT for key: ${cacheKey}`);
            return cached;
        }
        console.log(`Cache MISS for key: ${cacheKey}`);
        // For reaction: lower times are better
        // For others: higher scores are better
        const higherIsBetter = ['memory', 'visual', 'typing', 'aim'].includes(gameId);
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

        await this.cacheManager.set(cacheKey, leaderboard, 60 * 1000); // Cache for 1 minute
        return leaderboard;
    }
}
