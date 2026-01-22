const { useState } = React;

function CreateUserModal({ onClose, onSave }) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const body = { username, password };
            if (email) body.email = email;
            if (isAdmin) body.isAdmin = true;

            const response = await api('/admin/users', {
                method: 'POST',
                body: JSON.stringify(body),
            });

            if (response.ok) {
                onSave();
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to create user');
            }
        } catch (err) {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-5" onClick={onClose}>
            <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">Create New User</h2>
                    <button className="text-slate-400 hover:text-white text-3xl leading-none" onClick={onClose}>×</button>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">{error}</div>}

                    <div className="mb-4">
                        <label className="block text-slate-400 text-sm mb-2">Username *</label>
                        <input
                            type="text"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter username"
                            minLength={3}
                            required
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-slate-400 text-sm mb-2">Email (optional)</label>
                        <input
                            type="email"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="user@example.com"
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-slate-400 text-sm mb-2">Password *</label>
                        <input
                            type="password"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimum 8 characters"
                            minLength={8}
                            required
                        />
                    </div>

                    <div className="mb-6">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                className="w-5 h-5 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-800"
                                checked={isAdmin}
                                onChange={(e) => setIsAdmin(e.target.checked)}
                            />
                            <span className="text-slate-300">Grant admin privileges</span>
                        </label>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            type="button"
                            className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-semibold py-3.5 rounded-xl transition-colors"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-colors"
                            disabled={loading}
                        >
                            {loading ? 'Creating...' : 'Create User'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
