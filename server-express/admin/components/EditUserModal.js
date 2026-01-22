const { useState } = React;

function EditUserModal({ user, onClose, onSave }) {
    const [username, setUsername] = useState(user.username);
    const [email, setEmail] = useState(user.email || '');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const body = {};
            if (username !== user.username) body.username = username;
            if (email !== (user.email || '')) body.email = email;
            if (password) body.password = password;

            if (Object.keys(body).length === 0) {
                setError('No changes made');
                setLoading(false);
                return;
            }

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
        } catch (err) {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    const handleResetProgress = async () => {
        if (!confirm(`Reset all progress for ${user.username}? This will delete all their scores.`)) return;

        setLoading(true);
        try {
            const response = await api(`/admin/users/${user.id}/progress`, { method: 'DELETE' });
            if (response.ok) {
                const data = await response.json();
                alert(`Progress reset! ${data.deletedScores} scores deleted.`);
                onSave();
            } else {
                const data = await response.json();
                alert(data.error || 'Failed to reset progress');
            }
        } catch (err) {
            alert('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-5" onClick={onClose}>
            <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">Edit User</h2>
                    <button className="text-slate-400 hover:text-white text-3xl leading-none" onClick={onClose}>×</button>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>}

                    <div className="mb-4">
                        <label className="block text-slate-400 text-sm mb-2">Username</label>
                        <input
                            type="text"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            minLength={3}
                            required
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-slate-400 text-sm mb-2">Email</label>
                        <input
                            type="email"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="user@example.com"
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-slate-400 text-sm mb-2">New Password (leave blank to keep current)</label>
                        <input
                            type="password"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            minLength={8}
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 mt-6">
                        <button
                            type="submit"
                            className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-colors"
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                            type="button"
                            className="flex-1 bg-red-500/20 text-red-500 hover:bg-red-500/30 font-semibold py-3.5 rounded-xl transition-colors"
                            onClick={handleResetProgress}
                            disabled={loading}
                        >
                            Reset Progress
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
