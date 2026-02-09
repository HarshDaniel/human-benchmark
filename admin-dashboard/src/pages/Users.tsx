import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authUtils } from '../utils/auth';
import { useAuth } from '../hooks/useAuth';
import { User, Pagination } from '../types';
import CreateUserModal from '../components/CreateUserModal';
import EditUserModal from '../components/EditUserModal';

export default function Users() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [creatingUser, setCreatingUser] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async (page = 1, searchTerm = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (searchTerm) params.append('search', searchTerm);

      const response = await authUtils.api<{ users: User[]; pagination: Pagination }>(
        `/admin/users?${params}`
      );
      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }
      if (response.ok && response.data) {
        setUsers(response.data.users);
        setPagination(response.data.pagination);
      } else {
        setError('Failed to load users');
      }
    } catch {
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadUsers(1, search);
  };

  const handleDelete = async (user: User) => {
    if (!confirm(`Delete ${user.username}? This will delete all their data.`)) return;

    try {
      const response = await authUtils.api(`/admin/users/${user.id}`, { method: 'DELETE' });
      if (response.ok) {
        loadUsers(pagination?.page || 1, search);
      } else {
        alert(response.error || 'Failed to delete user');
      }
    } catch {
      alert('Cannot connect to server');
    }
  };

  const handleToggleAdmin = async (user: User) => {
    const action = user.is_admin ? 'remove admin from' : 'promote';
    if (!confirm(`${action} ${user.username}?`)) return;

    try {
      const response = await authUtils.api(`/admin/users/${user.id}/admin`, { method: 'PUT' });
      if (response.ok) {
        loadUsers(pagination?.page || 1, search);
      } else {
        alert(response.error || 'Failed to update admin status');
      }
    } catch {
      alert('Cannot connect to server');
    }
  };

  const handleResetProgress = async (user: User) => {
    if (
      !confirm(
        `Reset all progress for ${user.username}? This will delete all their scores and cannot be undone.`
      )
    )
      return;

    try {
      const response = await authUtils.api<{ deletedScores: number }>(
        `/admin/users/${user.id}/progress`,
        { method: 'DELETE' }
      );
      if (response.ok && response.data) {
        alert(`Successfully deleted ${response.data.deletedScores} scores for ${user.username}`);
        loadUsers(pagination?.page || 1, search);
      } else {
        alert(response.error || 'Failed to reset progress');
      }
    } catch {
      alert('Cannot connect to server');
    }
  };

  const handleEditSave = () => {
    setEditingUser(null);
    loadUsers(pagination?.page || 1, search);
  };

  const handleCreateSave = () => {
    setCreatingUser(false);
    loadUsers(1, search);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <header className="bg-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">User Management</h1>
          <div className="flex gap-4">
            <button
              onClick={() => navigate('/')}
              className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg transition-colors"
            >
              Back to Dashboard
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
        {/* Search and Create */}
        <div className="mb-6 flex gap-4">
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search users..."
              className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSearch}
              className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg transition-colors"
            >
              Search
            </button>
          </div>
          <button
            onClick={() => setCreatingUser(true)}
            className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded-lg transition-colors"
          >
            Create User
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl">Loading...</div>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="text-red-400 text-xl">{error}</div>
          </div>
        ) : (
          <>
            {/* Users Table */}
            <div className="bg-slate-800 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-700">
                      <th className="text-left py-3 px-4">Username</th>
                      <th className="text-left py-3 px-4">Email</th>
                      <th className="text-center py-3 px-4">Admin</th>
                      <th className="text-center py-3 px-4">Scores</th>
                      <th className="text-left py-3 px-4">Joined</th>
                      <th className="text-right py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id} className="border-b border-slate-700/50">
                        <td className="py-3 px-4">{user.username}</td>
                        <td className="py-3 px-4 text-slate-400">{user.email || 'N/A'}</td>
                        <td className="py-3 px-4 text-center">
                          {user.is_admin ? (
                            <span className="text-green-400">✓</span>
                          ) : (
                            <span className="text-slate-600">✗</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">{user.score_count}</td>
                        <td className="py-3 px-4 text-slate-400">
                          {authUtils.formatDate(user.created_at)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setEditingUser(user)}
                              className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleToggleAdmin(user)}
                              className="bg-purple-600 hover:bg-purple-700 px-3 py-1 rounded text-sm transition-colors"
                            >
                              {user.is_admin ? 'Demote' : 'Promote'}
                            </button>
                            {user.score_count > 0 && (
                              <button
                                onClick={() => handleResetProgress(user)}
                                className="bg-orange-600 hover:bg-orange-700 px-3 py-1 rounded text-sm transition-colors"
                              >
                                Reset
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(user)}
                              className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="mt-6 flex justify-center gap-2">
                <button
                  onClick={() => loadUsers(pagination.page - 1, search)}
                  disabled={pagination.page === 1}
                  className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 px-4 py-2 rounded-lg transition-colors"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-slate-400">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  onClick={() => loadUsers(pagination.page + 1, search)}
                  disabled={pagination.page === pagination.pages}
                  className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 px-4 py-2 rounded-lg transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={handleEditSave}
        />
      )}
      {creatingUser && (
        <CreateUserModal onClose={() => setCreatingUser(false)} onSave={handleCreateSave} />
      )}
    </div>
  );
}
