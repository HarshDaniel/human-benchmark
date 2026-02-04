// API Types - migrated from React types.ts

export interface User {
    id: number;
    username: string;
    email: string | null;
    is_admin: number;
    created_at: number;
    score_count: number;
}

export interface GameStats {
    gameId: string;
    plays: number;
    avgScore: number;
    minScore: number | null;
    maxScore: number | null;
}

export interface TopPerformer {
    gameId: string;
    username: string;
    score: number;
}

export interface DailyData {
    date: string;
    count: number;
}

export interface Stats {
    users: number;
    scores: number;
    admins: number;
    gameStats: GameStats[];
    recentUsers: { username: string; created_at: number }[];
    dailyRegistrations: DailyData[];
    dailyScores: DailyData[];
    gamePopularity: { gameId: string; count: number }[];
    topPerformers: TopPerformer[];
    scoresTrend: { date: string; gameId: string; avgScore: number; count: number }[];
}

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    pages: number;
}

export interface UsersResponse {
    users: User[];
    pagination: Pagination;
}
