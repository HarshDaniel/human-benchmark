import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { authUtils } from '../utils/auth';
import { useAuth } from '../hooks/useAuth';
import { Stats } from '../types';
import { getGameName, getGameColor, getGameUnit, isLowerBetter } from '../utils/gameConfig';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

export default function Dashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await authUtils.api<Stats>('/admin/stats');
      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }
      if (response.ok && response.data) {
        setStats(response.data);
      } else {
        setError('Failed to load stats');
      }
    } catch {
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-red-400 text-xl">{error}</div>
      </div>
    );
  }

  if (!stats) return null;

  // Activity chart data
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

  const activityData = {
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
  };

  const activityOptions = {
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
  };

  // Popularity chart data
  const gameLabels = (stats.gamePopularity || []).map((g) => getGameName(g.gameId));
  const gameCounts = (stats.gamePopularity || []).map((g) => g.count);
  const gameColors = (stats.gamePopularity || []).map((g) => getGameColor(g.gameId));

  const popularityData = {
    labels: gameLabels,
    datasets: [
      {
        data: gameCounts,
        backgroundColor: gameColors,
        borderWidth: 0,
      },
    ],
  };

  const popularityOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right' as const, labels: { color: '#94a3b8' } },
      title: { display: true, text: 'Game Popularity', color: '#fff' },
    },
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <header className="bg-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <div className="flex gap-4">
            <button
              onClick={() => navigate('/users')}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
            >
              Manage Users
            </button>
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6">
            <div className="text-slate-400 text-sm">Total Users</div>
            <div className="text-3xl font-bold mt-2">{stats.users}</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-6">
            <div className="text-slate-400 text-sm">Total Scores</div>
            <div className="text-3xl font-bold mt-2">{stats.scores}</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-6">
            <div className="text-slate-400 text-sm">Admins</div>
            <div className="text-3xl font-bold mt-2">{stats.admins}</div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6" style={{ height: '400px' }}>
            <Line data={activityData} options={activityOptions} />
          </div>
          <div className="bg-slate-800 rounded-lg p-6" style={{ height: '400px' }}>
            <Doughnut data={popularityData} options={popularityOptions} />
          </div>
        </div>

        {/* Game Stats */}
        <div className="bg-slate-800 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Game Statistics</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4">Game</th>
                  <th className="text-right py-3 px-4">Plays</th>
                  <th className="text-right py-3 px-4">Avg Score</th>
                  <th className="text-right py-3 px-4">Min Score</th>
                  <th className="text-right py-3 px-4">Max Score</th>
                </tr>
              </thead>
              <tbody>
                {stats.gameStats.map((game) => (
                  <tr key={game.gameId} className="border-b border-slate-700/50">
                    <td className="py-3 px-4">{getGameName(game.gameId)}</td>
                    <td className="text-right py-3 px-4">{game.plays}</td>
                    <td className="text-right py-3 px-4">
                      {Number(game.avgScore).toFixed(1)} {getGameUnit(game.gameId)}
                    </td>
                    <td className="text-right py-3 px-4">
                      {game.minScore !== null ? `${game.minScore} ${getGameUnit(game.gameId)}` : 'N/A'}
                    </td>
                    <td className="text-right py-3 px-4">
                      {game.maxScore !== null ? `${game.maxScore} ${getGameUnit(game.gameId)}` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Performers */}
        <div className="bg-slate-800 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Top Performers</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4">Game</th>
                  <th className="text-left py-3 px-4">Username</th>
                  <th className="text-right py-3 px-4">Score</th>
                </tr>
              </thead>
              <tbody>
                {stats.topPerformers.map((performer, idx) => (
                  <tr key={idx} className="border-b border-slate-700/50">
                    <td className="py-3 px-4">{getGameName(performer.gameId)}</td>
                    <td className="py-3 px-4">{performer.username}</td>
                    <td className="text-right py-3 px-4">
                      {performer.score} {getGameUnit(performer.gameId)}
                      {isLowerBetter(performer.gameId) && <span className="text-green-400 ml-2">↓</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Users */}
        <div className="bg-slate-800 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Recent Users</h2>
          <div className="space-y-2">
            {stats.recentUsers.map((user, idx) => (
              <div key={idx} className="flex justify-between py-2 border-b border-slate-700/50">
                <span>{user.username}</span>
                <span className="text-slate-400">{authUtils.formatDate(user.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
