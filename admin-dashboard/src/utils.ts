const API_URL = '/api';

export const getToken = (): string | null => localStorage.getItem('admin_token');
export const setToken = (token: string): void => localStorage.setItem('admin_token', token);
export const removeToken = (): void => localStorage.removeItem('admin_token');

export const formatDate = (timestamp: number | null): string => {
    if (!timestamp) return 'Unknown';
    return new Date(timestamp * 1000).toLocaleDateString();
};

export const api = async (endpoint: string, options: RequestInit = {}): Promise<Response> => {
    const token = getToken();
    return fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers,
        },
    });
};
