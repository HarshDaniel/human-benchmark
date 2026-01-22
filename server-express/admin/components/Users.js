const { useState, useEffect, useCallback } = React;

function Users({ onBack, onLogout }) {
    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editingUser, setEditingUser] = useState(null);
    const [creatingUser, setCreatingUser] = useState(false);

    const loadUsers = useCallback(async (page = 1, searchTerm = '') => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page, limit: 20 });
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
        } catch (err) {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    }, [onLogout]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleSearch = (e) => {
        e.preventDefault();
        loadUsers(1, search);
    };

    const handleDelete = async (user) => {
        if (!confirm(`Delete ${user.username}? This will delete all their data.`)) return;

        try {
            const response = await api(`/admin/users/${user.id}`, { method: 'DELETE' });
            if (response.ok) {
                loadUsers(pagination?.page || 1, search);
            } else {
                const data = await response.json();
                alert(data.error || 'Failed to delete user');
            }
        } catch (err) {
            alert('Cannot connect to server');
        }
    };

    const handleToggleAdmin = async (user) => {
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
        } catch (err) {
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
        <div className="max-w-6xl mx-auto p-6">
            {editingUser && (
                <EditUserModal
                    user={editingUser}
                    onClose={() => setEditingUser(null)}
                    onSave={handleEditSave}
                />
            )}

            {creatingUser && (
                <CreateUserModal
                    onClose={() => setCreatingUser(false)}
                    onSave={handleCreateSave}
                />
            )}

            <div className="flex flex-col md:flex-row items-center gap-4 mb-8">
                <button
                    className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-xl font-semibold transition-colors"
                    onClick={onBack}
                >
                    ← Back
                </button>
                <h1 className="text-3xl font-bold flex-1">User Management</h1>
                <button
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold transition-colors"
                    onClick={() => setCreatingUser(true)}
                >
                    + Create User
                </button>
            </div>

            <form className="flex gap-3 mb-6" onSubmit={handleSearch}>
                <input
                    type="text"
                    className="flex-1 p-3 bg-slate-800 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                    placeholder="Search users..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors">Search</button>
            </form>

            {error && <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>}

            {loading ? (
                <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
                    <div className="w-10 h-10 border-3 border-slate-600 border-t-blue-500 rounded-full animate-spin"></div>
                </div>
            ) : (
                <>
                    {users.map((user) => (
                        <div key={user.id} className="bg-slate-800 rounded-xl p-4 mb-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-lg font-bold">{user.username}</span>
                                    {user.is_admin && <span className="bg-blue-500 text-white px-2 py-0.5 rounded text-xs font-semibold">Admin</span>}
                                </div>
                                <div className="text-slate-400 text-sm">{user.email || 'No email'}</div>
                                <div className="text-slate-500 text-xs mt-1">
                                    Joined: {formatDate(user.created_at)} • {user.score_count} scores
                                </div>
                            </div>
                            <div className="flex gap-2 w-full md:w-auto">
                                <button
                                    className="flex-1 md:flex-none bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
                                    onClick={() => setEditingUser(user)}
                                >
                                    Edit
                                </button>
                                <button
                                    className="flex-1 md:flex-none bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
                                    onClick={() => handleToggleAdmin(user)}
                                >
                                    {user.is_admin ? 'Demote' : 'Promote'}
                                </button>
                                <button
                                    className="flex-1 md:flex-none bg-red-500/20 text-red-500 hover:bg-red-500/30 px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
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
                                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
                                disabled={pagination.page === 1}
                                onClick={() => loadUsers(pagination.page - 1, search)}
                            >
                                Previous
                            </button>
                            <span className="text-slate-400 text-sm">
                                Page {pagination.page} of {pagination.pages}
                            </span>
                            <button
                                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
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
