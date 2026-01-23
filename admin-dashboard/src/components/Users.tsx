import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { api, formatDate } from '../utils';
import type { User, Pagination } from '../types';

interface UsersProps {
    onBack: () => void;
    onLogout: () => void;
}

interface EditModalProps {
    user: User;
    onClose: () => void;
    onSave: () => void;
}

interface CreateModalProps {
    onClose: () => void;
    onSave: () => void;
}

function EditUserModal({ user, onClose, onSave }: EditModalProps) {
    const [username, setUsername] = useState(user.username);
    const [email, setEmail] = useState(user.email || '');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const body: Record<string, string> = {};
            if (username !== user.username) body.username = username;
            if (email !== (user.email || '')) body.email = email;
            if (password) body.password = password;

            const response = await api(`/admin/users/${user.id}`, {
                method: 'PUT',
                body: JSON.stringify(body),
            });

            if (response.ok) {
                onSave();
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to update user');
            }
        } catch {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md">
                <h2 className="text-xl font-bold text-white mb-4">Edit User</h2>
                <form onSubmit={handleSubmit}>
                    {error && <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>}
                    <div className="mb-4">
                        <label className="block text-sm text-slate-400 mb-1">Username</label>
                        <input
                            type="text"
                            className="w-full p-3 bg-slate-900 border border-slate-600 rounded-xl text-white"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm text-slate-400 mb-1">Email</label>
                        <input
                            type="email"
                            className="w-full p-3 bg-slate-900 border border-slate-600 rounded-xl text-white"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm text-slate-400 mb-1">New Password (leave blank to keep)</label>
                        <input
                            type="password"
                            className="w-full p-3 bg-slate-900 border border-slate-600 rounded-xl text-white"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            className="flex-1 bg-slate-700 text-white py-3 rounded-xl font-semibold"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 bg-blue-500 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function CreateUserModal({ onClose, onSave }: CreateModalProps) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await api('/admin/users', {
                method: 'POST',
                body: JSON.stringify({ username, email, password, isAdmin }),
            });

            if (response.ok) {
                onSave();
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to create user');
            }
        } catch {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md">
                <h2 className="text-xl font-bold text-white mb-4">Create User</h2>
                <form onSubmit={handleSubmit}>
                    {error && <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>}
                    <div className="mb-4">
                        <label className="block text-sm text-slate-400 mb-1">Username</label>
                        <input
                            type="text"
                            className="w-full p-3 bg-slate-900 border border-slate-600 rounded-xl text-white"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm text-slate-400 mb-1">Email</label>
                        <input
                            type="email"
                            className="w-full p-3 bg-slate-900 border border-slate-600 rounded-xl text-white"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm text-slate-400 mb-1">Password</label>
                        <input
                            type="password"
                            className="w-full p-3 bg-slate-900 border border-slate-600 rounded-xl text-white"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-4 flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="isAdmin"
                            checked={isAdmin}
                            onChange={(e) => setIsAdmin(e.target.checked)}
                            className="w-4 h-4"
                        />
                        <label htmlFor="isAdmin" className="text-slate-300">Admin privileges</label>
                    </div>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            className="flex-1 bg-slate-700 text-white py-3 rounded-xl font-semibold"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 bg-green-500 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
                            disabled={loading}
                        >
                            {loading ? 'Creating...' : 'Create'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function Users({ onBack, onLogout }: UsersProps) {
    const [users, setUsers] = useState<User[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [creatingUser, setCreatingUser] = useState(false);

    const loadUsers = useCallback(async (page = 1, searchTerm = '') => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), limit: '20' });
            if (searchTerm) params.append('search', searchTerm);

            const response = await api(`/admin/users?${params}`);
            if (response.status === 401 || response.status === 403) {
                onLogout();
                return;
            }
            if (response.ok) {
                const data = await response.json();
                setUsers(data.users);
                setPagination(data.pagination);
            } else {
                setError('Failed to load users');
            }
        } catch {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    }, [onLogout]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        loadUsers(1, search);
    };

    const handleDelete = async (user: User) => {
        if (!confirm(`Delete ${user.username}? This will delete all their data.`)) return;

        try {
            const response = await api(`/admin/users/${user.id}`, { method: 'DELETE' });
            if (response.ok) {
                loadUsers(pagination?.page || 1, search);
            } else {
                const data = await response.json();
                alert(data.error || 'Failed to delete user');
            }
        } catch {
            alert('Cannot connect to server');
        }
    };

    const handleToggleAdmin = async (user: User) => {
        const action = user.is_admin ? 'remove admin from' : 'promote';
        if (!confirm(`${action} ${user.username}?`)) return;

        try {
            const response = await api(`/admin/users/${user.id}/admin`, { method: 'PUT' });
            if (response.ok) {
                loadUsers(pagination?.page || 1, search);
            } else {
                const data = await response.json();
                alert(data.error || 'Failed to update admin status');
            }
        } catch {
            alert('Cannot connect to server');
        }
    };

    const handleResetProgress = async (user: User) => {
        if (!confirm(`Reset all progress for ${user.username}? This will delete all their scores and cannot be undone.`)) return;

        try {
            const response = await api(`/admin/users/${user.id}/progress`, { method: 'DELETE' });
            if (response.ok) {
                const data = await response.json();
                alert(`Successfully deleted ${data.deletedScores} scores for ${user.username}`);
                loadUsers(pagination?.page || 1, search);
            } else {
                const data = await response.json();
                alert(data.error || 'Failed to reset progress');
            }
        } catch {
            alert('Cannot connect to server');
        }
    };

    return (
        <div className="w-full p-6 bg-slate-900 min-h-screen text-white">
            {editingUser && (
                <EditUserModal
                    user={editingUser}
                    onClose={() => setEditingUser(null)}
                    onSave={() => {
                        setEditingUser(null);
                        loadUsers(pagination?.page || 1, search);
                    }}
                />
            )}

            {creatingUser && (
                <CreateUserModal
                    onClose={() => setCreatingUser(false)}
                    onSave={() => {
                        setCreatingUser(false);
                        loadUsers(1, search);
                    }}
                />
            )}

            <div className="flex flex-col md:flex-row items-center gap-4 mb-8">
                <button
                    className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-xl font-semibold"
                    onClick={onBack}
                >
                    ← Back
                </button>
                <h1 className="text-3xl font-bold flex-1">User Management</h1>
                <button
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold"
                    onClick={() => setCreatingUser(true)}
                >
                    + Create User
                </button>
            </div>

            <form className="flex gap-3 mb-6" onSubmit={handleSearch}>
                <input
                    type="text"
                    className="flex-1 p-3 bg-slate-800 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    placeholder="Search users..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl">
                    Search
                </button>
            </form>

            {error && <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>}

            {loading ? (
                <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
                    <div className="w-10 h-10 border-4 border-slate-600 border-t-blue-500 rounded-full animate-spin" />
                </div>
            ) : (
                <>
                    {users.map((user) => (
                        <div key={user.id} className="bg-slate-800 rounded-xl p-4 mb-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-lg font-bold">{user.username}</span>
                                    {user.is_admin ? <span className="bg-blue-500 text-white px-2 py-0.5 rounded text-xs font-semibold">Admin</span> : null}
                                </div>
                                <div className="text-slate-400 text-sm">{user.email || 'No email'}</div>
                                <div className="text-slate-500 text-xs mt-1">
                                    Joined: {formatDate(user.created_at)} • {user.score_count} scores
                                </div>
                            </div>
                            <div className="flex gap-2 w-full md:w-auto">
                                <button
                                    className="flex-1 md:flex-none bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                                    onClick={() => setEditingUser(user)}
                                >
                                    Edit
                                </button>
                                <button
                                    className="flex-1 md:flex-none bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                                    onClick={() => handleToggleAdmin(user)}
                                >
                                    {user.is_admin ? 'Demote' : 'Promote'}
                                </button>
                                <button
                                    className="flex-1 md:flex-none bg-amber-500/20 text-amber-500 hover:bg-amber-500/30 px-4 py-2 rounded-xl text-sm font-semibold"
                                    onClick={() => handleResetProgress(user)}
                                >
                                    Reset
                                </button>
                                <button
                                    className="flex-1 md:flex-none bg-red-500/20 text-red-500 hover:bg-red-500/30 px-4 py-2 rounded-xl text-sm font-semibold"
                                    onClick={() => handleDelete(user)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}

                    {pagination && pagination.pages > 1 && (
                        <div className="flex justify-center items-center gap-4 mt-6">
                            <button
                                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                                disabled={pagination.page === 1}
                                onClick={() => loadUsers(pagination.page - 1, search)}
                            >
                                Previous
                            </button>
                            <span className="text-slate-400 text-sm">
                                Page {pagination.page} of {pagination.pages}
                            </span>
                            <button
                                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                                disabled={pagination.page === pagination.pages}
                                onClick={() => loadUsers(pagination.page + 1, search)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
