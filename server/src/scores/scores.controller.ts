import { Controller, Get, Post, Body, Param, UseGuards, Request, ForbiddenException, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScoresService, LeaderboardEntry } from './scores.service';

@Controller('api')
export class ScoresController {
    constructor(private scoresService: ScoresService) { }

    // Public endpoint - no auth required
    @Get('leaderboard/:gameId')
    async getLeaderboard(@Param('gameId') gameId: string): Promise<LeaderboardEntry[]> {
        return this.scoresService.getLeaderboard(gameId);
    }

    @UseGuards(JwtAuthGuard)
    @Get('scores/:username')
    async getUserScores(@Request() req: any, @Param('username') username: string) {
        if (req.user.username !== username) {
            throw new ForbiddenException('Access denied');
        }
        return this.scoresService.getUserScores(username);
    }

    @UseGuards(JwtAuthGuard)
    @Get('highscores/:username')
    async getUserHighscores(@Request() req: any, @Param('username') username: string) {
        if (req.user.username !== username) {
            throw new ForbiddenException('Access denied');
        }
        return this.scoresService.getUserHighscores(username);
    }

    @UseGuards(JwtAuthGuard)
    @Post('scores')
    async submitScore(@Request() req: any, @Body() body: any) {
        // Body: { id, username, gameId, score, timestamp }
        if (req.user.username !== body.username) {
            throw new ForbiddenException('Access denied');
        }
        if (!body.gameId || body.score === undefined) {
            throw new BadRequestException('Invalid score data');
        }

        await this.scoresService.submitScore({
            id: body.id,
            username: body.username,
            gameId: body.gameId,
            score: body.score,
            timestamp: body.timestamp || Date.now(),
        });

        return { message: 'Score saved successfully' };
    }
}
