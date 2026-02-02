/**
 * Cache TTL (Time To Live) constants in milliseconds
 * Standardized across the application for consistency
 */
export const CacheTTL = {
    /** User session data from JWT validation - 5 minutes */
    USER_SESSION: 5 * 60 * 1000,

    /** Leaderboard data - 2 minutes */
    LEADERBOARD: 2 * 60 * 1000,

    /** User high scores - 5 minutes */
    USER_HIGHSCORES: 5 * 60 * 1000,
} as const;

/**
 * Cache key generators for consistency
 */
export const CacheKey = {
    userSession: (userId: number) => `user_session:${userId}`,
    leaderboard: (gameId: string) => `leaderboard:${gameId}`,
    userHighscores: (username: string) => `user_highscores:${username}`,
} as const;
