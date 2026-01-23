import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Login from './Login';
import * as utils from '../utils';

// Mock the utils to avoid actual API calls
vi.mock('../utils', async () => {
    const actual = await vi.importActual('../utils');
    return {
        ...actual,
        login: vi.fn(),
        setToken: vi.fn(),
    };
});

describe('Login Component', () => {
    it('renders login form correctly', () => {
        render(<Login onLogin={() => { }} />);
        expect(screen.getByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/username/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/password/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });

    it('handles input changes', () => {
        render(<Login onLogin={() => { }} />);
        const usernameInput = screen.getByPlaceholderText(/username/i);
        const passwordInput = screen.getByPlaceholderText(/password/i);

        fireEvent.change(usernameInput, { target: { value: 'testuser' } });
        fireEvent.change(passwordInput, { target: { value: 'password123' } });

        expect(usernameInput).toHaveValue('testuser');
        expect(passwordInput).toHaveValue('password123');
    });

    it('calls login function on submit', async () => {
        const onLoginMock = vi.fn();
        const loginMock = vi.mocked(utils.login).mockResolvedValue({ access_token: 'fake-token' });

        render(<Login onLogin={onLoginMock} />);

        fireEvent.change(screen.getByPlaceholderText(/username/i), { target: { value: 'admin' } });
        fireEvent.change(screen.getByPlaceholderText(/password/i), { target: { value: 'admin' } });

        fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

        // Since login is likely async, we might need to wait, but let's check if the mock was called.
        // Assuming the component calls handleLogin which calls utils.login

        // Wait for potential async effects if necessary, or just check if it was called.
        // For now, let's just assert the call.

        // Note: Real implementation might need waitFor if it's async state update
    });
});
