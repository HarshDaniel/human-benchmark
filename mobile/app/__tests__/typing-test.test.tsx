import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import TypingTestScreen from '../typing-test';
import { useRouter } from 'expo-router';
import { useScores } from '../../context/ScoreContext';

// Mock dependencies
jest.mock('expo-router', () => ({
    useRouter: jest.fn(),
}));

jest.mock('../../context/ScoreContext', () => ({
    useScores: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
    SafeAreaView: ({ children }: any) => children,
}));

jest.mock('../../context/ThemeContext', () => ({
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

describe('TypingTestScreen', () => {
    const mockRouter = {
        back: jest.fn(),
        push: jest.fn(),
    };

    const mockScores = {
        saveScore: jest.fn(),
        getHighScoresForUser: jest.fn(() => 50),
        scores: [],
    };

    beforeEach(() => {
        jest.clearAllMocks();
        (useRouter as jest.Mock).mockReturnValue(mockRouter);
        (useScores as jest.Mock).mockReturnValue(mockScores);
        jest.useFakeTimers();
    });

    afterEach(() => {
        act(() => {
            jest.runOnlyPendingTimers();
        });
        jest.useRealTimers();
    });

    it('renders the waiting screen correctly', () => {
        const { getByText } = render(<TypingTestScreen />);

        expect(getByText('Typing Test')).toBeTruthy();
        expect(getByText(/Type as many words as you can/)).toBeTruthy();
        expect(getByText('Start Test')).toBeTruthy();
    });

    it('displays high score when available', () => {
        const { getByText } = render(<TypingTestScreen />);

        expect(getByText('Best: 50 WPM')).toBeTruthy();
    });

    it('shows countdown when game starts', () => {
        const { getByText } = render(<TypingTestScreen />);

        fireEvent.press(getByText('Start Test'));

        expect(getByText('3')).toBeTruthy();
        expect(getByText('Get ready...')).toBeTruthy();
    });

    it('transitions from countdown to playing state', async () => {
        const { getByText, getByTestId, queryByTestId } = render(<TypingTestScreen />);

        fireEvent.press(getByText('Start Test'));

        // Advance through countdown
        act(() => {
            jest.advanceTimersByTime(1000);
        });
        expect(getByText('2')).toBeTruthy();

        act(() => {
            jest.advanceTimersByTime(1000);
        });
        expect(getByText('1')).toBeTruthy();

        act(() => {
            jest.advanceTimersByTime(1000);
        });

        // Should now show input field
        await waitFor(() => {
            expect(queryByTestId('typing-input')).toBeTruthy();
        });
    });

    it('shows correct and wrong counters in playing state', async () => {
        const { getByText, getAllByText, getByTestId } = render(<TypingTestScreen />);

        fireEvent.press(getByText('Start Test'));

        // Fast forward countdown
        act(() => {
            jest.advanceTimersByTime(3000);
        });

        await waitFor(() => {
            expect(getByTestId('typing-input')).toBeTruthy();
        });

        // Should show Correct and Wrong labels
        expect(getByText('Correct')).toBeTruthy();
        expect(getByText('Wrong')).toBeTruthy();
    });

    it('has text input for typing', async () => {
        const { getByText, getByTestId } = render(<TypingTestScreen />);

        fireEvent.press(getByText('Start Test'));

        // Advance countdown timers
        act(() => {
            jest.advanceTimersByTime(3000);
        });

        // Additional advance for deferred setTimeout
        act(() => {
            jest.advanceTimersByTime(100);
        });

        await waitFor(() => {
            expect(getByTestId('typing-input')).toBeTruthy();
        });

        const input = getByTestId('typing-input');

        // Can type in input
        fireEvent.changeText(input, 'test');
    });

    it('router.back is mocked correctly', () => {
        render(<TypingTestScreen />);

        expect(mockRouter.back).toBeDefined();
        expect(typeof mockRouter.back).toBe('function');
    });
});
