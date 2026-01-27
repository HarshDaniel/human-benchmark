import React from 'react';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import MemoryTestScreen from '../memory-test';

// Mock expo-router
jest.mock('expo-router', () => ({
    useRouter: () => ({
        back: jest.fn(),
    }),
}));

// Mock useScores
const mockSaveScore = jest.fn();
const mockGetHighScoresForUser = jest.fn();
jest.mock('../../context/ScoreContext', () => ({
    useScores: () => ({
        saveScore: mockSaveScore,
        getHighScoresForUser: mockGetHighScoresForUser,
    }),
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

jest.mock('react-native-safe-area-context', () => ({
    SafeAreaView: ({ children }: any) => children,
}));

describe('MemoryTestScreen', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockSaveScore.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('renders initial state correctly', () => {
        const { getByText } = render(<MemoryTestScreen />);
        expect(getByText('Sequence Memory')).toBeTruthy();
        expect(getByText('Start Game')).toBeTruthy();
    });

    it('starts game and shows sequence', async () => {
        const { getByText } = render(<MemoryTestScreen />);

        fireEvent.press(getByText('Start Game'));

        expect(getByText('Level: 1')).toBeTruthy();
        expect(getByText('Watch carefully...')).toBeTruthy();

        // Advance timers to finish sequence display
        act(() => {
            jest.advanceTimersByTime(2000);
        });

        await waitFor(() => {
            expect(getByText('Your turn!')).toBeTruthy();
        });
    });

    it('handles correct input and advances level', async () => {
        // Mock Math.random to always pick index 6 (0.4 * 16 = 6.4 → 6)
        jest.spyOn(Math, 'random').mockReturnValue(0.4);

        const { getByText, getByTestId } = render(<MemoryTestScreen />);

        fireEvent.press(getByText('Start Game'));

        // Advance timers for first level sequence
        act(() => {
            jest.advanceTimersByTime(2000);
        });

        // Tap the correct cell (index 14 because 0.4 * 36 = 14.4)
        fireEvent.press(getByTestId('cell-14'));

        // Level should advance after a delay
        act(() => {
            jest.advanceTimersByTime(1000);
        });

        await waitFor(() => {
            expect(getByText('Level: 2')).toBeTruthy();
        });
    });

    it('shows game over on wrong input', async () => {
        jest.spyOn(Math, 'random').mockReturnValue(0.4); // index 6

        const { getByText, getByTestId } = render(<MemoryTestScreen />);

        fireEvent.press(getByText('Start Game'));

        act(() => {
            jest.advanceTimersByTime(2000);
        });

        // Tap the WRONG cell (index 0)
        fireEvent.press(getByTestId('cell-0'));

        expect(getByText('Game Over!')).toBeTruthy();
        expect(getByText('You reached Level 0')).toBeTruthy(); // Because we failed at level 1, score is level-1
        expect(mockSaveScore).toHaveBeenCalledWith('memory', 0);
    });
});
