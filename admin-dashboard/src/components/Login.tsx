import { useState, type FormEvent } from 'react';
import { api, setToken } from '../utils';

interface LoginProps {
    onLogin: () => void;
}

export default function Login({ onLogin }: LoginProps) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await api('/login', {
                method: 'POST',
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) {
                try {
                    // Validate token format before parsing
                    if (!data.token || typeof data.token !== 'string') {
                        setError('Invalid token received from server');
                        return;
                    }

                    const parts = data.token.split('.');
                    if (parts.length !== 3) {
                        setError('Invalid token format');
                        return;
                    }

                    const payload = JSON.parse(atob(parts[1]));

                    if (!payload || typeof payload !== 'object') {
                        setError('Invalid token payload');
                        return;
                    }

                    if (!payload.isAdmin) {
                        setError('Access denied. Admin privileges required.');
                        return;
                    }

                    setToken(data.token);
                    onLogin();
                } catch (error) {
                    setError('Failed to validate token. Please try again.');
                }
            } else {
                setError(data.error || 'Login failed');
            }
        } catch {
            setError('Cannot connect to server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-5 bg-slate-900">
            <div className="bg-slate-800 rounded-2xl p-10 w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-5">
                        🛡️
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
                    <p className="text-slate-400">Sign in with admin credentials</p>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && (
                        <div className="bg-red-500/15 border border-red-500 text-red-500 rounded-lg p-3 mb-4">
                            {error}
                        </div>
                    )}

                    <div className="mb-4">
                        <input
                            type="text"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mb-4">
                        <input
                            type="password"
                            className="w-full p-3.5 bg-slate-900 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-colors"
                        disabled={loading}
                    >
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>
            </div>
        </div>
    );
}
