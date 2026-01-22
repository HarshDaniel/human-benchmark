import { useState, useEffect, useRef } from 'react';
import { Chart, type ChartConfiguration, registerables } from 'chart.js';
import { api, formatDate } from '../utils';
import type { Stats } from '../types';

Chart.register(...registerables);

interface DashboardProps {
    onNavigate: (page: string) => void;
    onLogout: () => void;
}

export default function Dashboard({ onNavigate, onLogout }: DashboardProps) {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const activityChartRef = useRef<HTMLCanvasElement>(null);
    const popularityChartRef = useRef<HTMLCanvasElement>(null);
    const chartsRef = useRef<{ activity?: Chart; popularity?: Chart }>({});

    useEffect(() => {
        loadStats();
        return () => {
            Object.values(chartsRef.current).forEach((chart) => chart?.destroy());
        };
    }, []);

    useEffect(() => {
        if (stats && !loading) {
            initCharts();
        }
    }, [stats, loading]);

    const loadStats = async () => {
        try {
            const response = await api('/admin/stats');
            if (response.status === 401 || response.status === 403) {
                onLogout();
                return;
            }
            if (response.ok) {
                setStats(await response.json());
            } else {
                setError('Failed to load stats');
            }
        } catch {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    const initCharts = () => {
        if (!stats || !activityChartRef.current || !popularityChartRef.current) return;

        Object.values(chartsRef.current).forEach((chart) => chart?.destroy());

        const dates = [
            ...new Set([
                ...(stats.dailyRegistrations || []).map((d) => d.date),
                ...(stats.dailyScores || []).map((d) => d.date),
            ]),
        ].sort();

        const registrationsData = dates.map(
            (date) => (stats.dailyRegistrations || []).find((d) => d.date === date)?.count || 0
        );
        const scoresData = dates.map(
            (date) => (stats.dailyScores || []).find((d) => d.date === date)?.count || 0
        );

        const activityConfig: ChartConfiguration = {
            type: 'line',
            data: {
                labels: dates.map((d) =>
                    new Date(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
                ),
                datasets: [
                    {
                        label: 'New Users',
                        data: registrationsData,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: true,
                    },
                    {
                        label: 'Scores Submitted',
                        data: scoresData,
                        borderColor: '#8b5cf6',
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        tension: 0.4,
                        fill: true,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#94a3b8' } },
                    title: { display: true, text: 'Activity (Last 7 Days)', color: '#fff' },
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
                    x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
                },
            },
        };

        chartsRef.current.activity = new Chart(activityChartRef.current, activityConfig);

        const gameLabels = (stats.gamePopularity || []).map((g) => g.gameId);
        const gameCounts = (stats.gamePopularity || []).map((g) => g.count);

        const popularityConfig: ChartConfiguration = {
            type: 'doughnut',
            data: {
                labels: gameLabels,
                datasets: [
                    {
                        data: gameCounts,
                        backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'],
                        borderWidth: 0,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { color: '#94a3b8' } },
                    title: { display: true, text: 'Game Popularity', color: '#fff' },
                },
            },
        };

        chartsRef.current.popularity = new Chart(popularityChartRef.current, popularityConfig);
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-slate-400 bg-slate-900">
                <div className="w-10 h-10 border-4 border-slate-600 border-t-blue-500 rounded-full animate-spin mb-4" />
                <p>Loading dashboard...</p>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto p-6 bg-slate-900 min-h-screen text-white">
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                <button
                    className="bg-red-500/20 text-red-500 hover:bg-red-500/30 px-4 py-2 rounded-xl font-semibold transition-colors"
                    onClick={onLogout}
                >
                    Logout
                </button>
            </div>

            {error && (
                <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                <div className="bg-slate-800 rounded-2xl p-6 text-center">
                    <div className="text-4xl font-bold text-blue-500 mb-1">{stats?.users || 0}</div>
                    <div className="text-sm text-slate-400">Total Users</div>
                </div>
                <div className="bg-slate-800 rounded-2xl p-6 text-center">
                    <div className="text-4xl font-bold text-blue-500 mb-1">{stats?.scores || 0}</div>
                    <div className="text-sm text-slate-400">Total Scores</div>
                </div>
                <div className="bg-slate-800 rounded-2xl p-6 text-center">
                    <div className="text-4xl font-bold text-blue-500 mb-1">{stats?.admins || 0}</div>
                    <div className="text-sm text-slate-400">Admins</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="bg-slate-800 rounded-2xl p-6 h-80">
                    <canvas ref={activityChartRef} />
                </div>
                <div className="bg-slate-800 rounded-2xl p-6 h-80">
                    <canvas ref={popularityChartRef} />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div
                    className="bg-slate-800 rounded-2xl p-6 cursor-pointer border border-slate-700 hover:border-blue-500 hover:-translate-y-0.5 transition-all"
                    onClick={() => onNavigate('users')}
                >
                    <div className="text-lg font-bold mb-1">👥 User Management</div>
                    <div className="text-slate-400 text-sm">View, search, and manage users</div>
                </div>
            </div>

            <div className="bg-slate-800 rounded-2xl p-6 mb-4">
                <h2 className="text-lg font-bold mb-4">Game Statistics</h2>
                {stats?.gameStats?.map((game) => (
                    <div key={game.gameId} className="flex justify-between items-center py-3 border-b border-slate-700 last:border-0">
                        <span className="capitalize font-medium">{game.gameId}</span>
                        <div className="flex gap-6 text-sm">
                            <span className="text-blue-500 px-2 py-1 bg-blue-500/10 rounded">{game.plays} plays</span>
                            <span className="text-slate-300">
                                Avg: <span className="text-white font-medium">{Math.round(game.avgScore)}</span>
                            </span>
                            {game.minScore !== null && (
                                <span className="text-slate-400">Best: {game.gameId === 'reaction' ? game.minScore : game.maxScore}</span>
                            )}
                        </div>
                    </div>
                ))}
                {!stats?.gameStats?.length && <p className="text-slate-500">No game data yet</p>}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-slate-800 rounded-2xl p-6">
                    <h2 className="text-lg font-bold mb-4">🏆 Top Performers</h2>
                    {stats?.topPerformers?.map((p, i) => (
                        <div key={i} className="flex justify-between items-center py-2 border-b border-slate-700 last:border-0">
                            <span className="capitalize text-slate-300">{p.gameId}</span>
                            <div className="text-right">
                                <div className="font-bold text-yellow-500">{p.score}</div>
                                <div className="text-xs text-slate-500">{p.username}</div>
                            </div>
                        </div>
                    ))}
                    {!stats?.topPerformers?.length && <p className="text-slate-500">No records yet</p>}
                </div>

                <div className="bg-slate-800 rounded-2xl p-6">
                    <h2 className="text-lg font-bold mb-4">Recent Users</h2>
                    {stats?.recentUsers?.map((user, i) => (
                        <div key={i} className="flex justify-between items-center py-3 border-b border-slate-700 last:border-0">
                            <span className="font-medium">{user.username}</span>
                            <span className="text-slate-500 text-sm">{formatDate(user.created_at)}</span>
                        </div>
                    ))}
                    {!stats?.recentUsers?.length && <p className="text-slate-500">No users yet</p>}
                </div>
            </div>
        </div>
    );
}
