import { Injectable } from '@angular/core';

const API_URL = '/api';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    getToken(): string | null {
        return localStorage.getItem('admin_token');
    }

    setToken(token: string): void {
        localStorage.setItem('admin_token', token);
    }

    removeToken(): void {
        localStorage.removeItem('admin_token');
    }

    isAuthenticated(): boolean {
        return !!this.getToken();
    }

    formatDate(timestamp: number | null): string {
        if (!timestamp) return 'Unknown';
        return new Date(timestamp * 1000).toLocaleDateString();
    }

    async api<T = any>(endpoint: string, options: RequestInit = {}): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
        const token = this.getToken();
        try {
            const response = await fetch(`${API_URL}${endpoint}`, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { Authorization: `Bearer ${token}` }),
                    ...options.headers,
                },
            });

            const data = await response.json().catch(() => null);

            return {
                ok: response.ok,
                status: response.status,
                data: response.ok ? data : undefined,
                error: !response.ok ? (data?.error || 'Request failed') : undefined
            };
        } catch {
            return { ok: false, status: 0, error: 'Cannot connect to server' };
        }
    }
}
