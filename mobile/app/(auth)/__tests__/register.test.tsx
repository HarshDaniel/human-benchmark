import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import RegisterScreen from '../register';
import { AuthProvider } from '../../../context/AuthContext';

// Mock expo-router
jest.mock('expo-router', () => ({
    useRouter: () => ({
        push: jest.fn(),
        replace: jest.fn(),
    }),
}));

// Mock useAuth
jest.mock('../../../context/AuthContext', () => {
    const actual = jest.requireActual('../../../context/AuthContext');
    return {
        ...actual,
        AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        useAuth: () => ({
            signUp: jest.fn(),
            user: null,
            isLoading: false,
        }),
    };
});

jest.mock('../../../context/ThemeContext', () => ({
    useTheme: () => ({
        colors: {
            background: '#0f172a',
            text: '#f8fafc',
            textSecondary: '#94a3b8',
            card: '#1e293b',
            border: '#334155',
            primary: '#3b82f6',
            success: '#22c55e',
            danger: '#ef4444',
            warning: '#f59e0b',
            iconBackground: 'rgba(59, 130, 246, 0.2)',
            inputBackground: '#0f172a',
        },
        isDark: true,
    }),
}));

describe('RegisterScreen', () => {
    it('renders correctly', async () => {
        const { getByPlaceholderText, getByText } = render(
            <AuthProvider>
                <RegisterScreen />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(getByPlaceholderText('Username')).toBeTruthy();
            expect(getByPlaceholderText('Email')).toBeTruthy();
            expect(getByPlaceholderText('Password')).toBeTruthy();
            expect(getByText('Sign Up')).toBeTruthy();
        });
    });

    it('shows error when fields are empty', () => {
        const { getByText } = render(
            <AuthProvider>
                <RegisterScreen />
            </AuthProvider>
        );

        fireEvent.press(getByText('Sign Up'));
        expect(getByText('Please fill in all fields')).toBeTruthy();
    });
});
