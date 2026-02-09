const CacheTTL = {
  USER_SESSION: 5 * 60 * 1000,    // 5 minutes
  LEADERBOARD: 2 * 60 * 1000,     // 2 minutes
  USER_HIGHSCORES: 5 * 60 * 1000, // 5 minutes
};

const CacheKey = {
  userSession: (userId) => `user_session:${userId}`,
  leaderboard: (gameId) => `leaderboard:${gameId}`,
  userHighscores: (username) => `user_highscores:${username}`,
};

module.exports = { CacheTTL, CacheKey };
