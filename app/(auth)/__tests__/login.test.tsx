import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import LoginScreen from '../login';
import { AuthProvider } from '../../../context/AuthContext';

// Mock expo-router
jest.mock('expo-router', () => ({
    useRouter: () => ({
        push: jest.fn(),
        replace: jest.fn(),
    }),
}));

// Mock useAuth is harder since it's used inside the screen, 
// so we wrap with AuthProvider or mock the context module.
jest.mock('../../../context/AuthContext', () => {
    const actual = jest.requireActual('../../../context/AuthContext');
    return {
        ...actual,
        AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        useAuth: () => ({
            signIn: jest.fn(),
            user: null,
            isLoading: false,
        }),
    };
});

describe('LoginScreen', () => {
    it('renders correctly', async () => {
        const { getByPlaceholderText, getByText } = render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        // Wait for components to be ready (handles async AuthProvider load)
        await waitFor(() => {
            expect(getByPlaceholderText('Username')).toBeTruthy();
            expect(getByPlaceholderText('Password')).toBeTruthy();
            expect(getByText('Sign In')).toBeTruthy();
        });
    });

    it('shows error when fields are empty', () => {
        const { getByText } = render(
            <AuthProvider>
                <LoginScreen />
            </AuthProvider>
        );

        fireEvent.press(getByText('Sign In'));
        expect(getByText('Please enter both username and password')).toBeTruthy();
    });
});
