import React from 'react';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import ReactionTimeScreen from '../reaction-time';
import { ScoreProvider } from '../../context/ScoreContext';

// Mock expo-router
jest.mock('expo-router', () => ({
    useRouter: () => ({
        back: jest.fn(),
    }),
}));

// Mock lucide-react-native
jest.mock('lucide-react-native', () => ({
    ChevronLeft: 'ChevronLeft',
    Zap: 'Zap',
    Timer: 'Timer',
    Trophy: 'Trophy',
    RotateCcw: 'RotateCcw',
    AlertCircle: 'AlertCircle',
}));

// Mock useScores
const mockSaveScore = jest.fn();
const mockGetHighScoresForUser = jest.fn();
jest.mock('../../context/ScoreContext', () => ({
    useScores: () => ({
        saveScore: mockSaveScore,
        getHighScoresForUser: mockGetHighScoresForUser,
    }),
    ScoreProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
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

describe('ReactionTimeScreen', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockSaveScore.mockClear();
        mockGetHighScoresForUser.mockReturnValue(null);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('renders initial state correctly', () => {
        const { getByText } = render(<ReactionTimeScreen />);
        expect(getByText('Reaction Time Test')).toBeTruthy();
        expect(getByText('Tap anywhere to start')).toBeTruthy();
    });

    it('transitions to ready state on press', () => {
        const { getByText, getByTestId } = render(<ReactionTimeScreen />);
        const touchArea = getByTestId('main-touch-area');

        fireEvent.press(touchArea);

        expect(getByText('Wait for green...')).toBeTruthy();
    });

    it('shows too soon if pressed during ready state', () => {
        const { getByText, getByTestId } = render(<ReactionTimeScreen />);
        const touchArea = getByTestId('main-touch-area');

        fireEvent.press(touchArea); // Start
        expect(getByText('Wait for green...')).toBeTruthy();

        fireEvent.press(touchArea); // Press too soon
        expect(getByText('Too soon!')).toBeTruthy();
    });

    it('transitions to go state and потом to result', async () => {
        // Mock Date.now to control time
        const startTime = 1000;
        const endTime = 1250;
        let nowCount = 0;
        jest.spyOn(Date, 'now').mockImplementation(() => {
            nowCount++;
            if (nowCount === 1) return startTime; // setStartTime
            return endTime; // finishTest
        });

        const { getByText, getByTestId } = render(<ReactionTimeScreen />);
        const touchArea = getByTestId('main-touch-area');

        fireEvent.press(touchArea); // Start

        // Fast-forward through the random delay (2-5s)
        act(() => {
            jest.advanceTimersByTime(5000);
        });

        expect(getByText('TAP!')).toBeTruthy();

        fireEvent.press(touchArea); // Finish

        expect(getByText('250ms')).toBeTruthy();
        expect(mockSaveScore).toHaveBeenCalledWith('reaction', 250);
    });

    it('shows too slow if no tap within 5 seconds of go state', () => {
        const { getByText, getByTestId } = render(<ReactionTimeScreen />);
        const touchArea = getByTestId('main-touch-area');

        fireEvent.press(touchArea); // Start

        // Fast-forward through random delay
        act(() => {
            jest.advanceTimersByTime(5000);
        });

        expect(getByText('TAP!')).toBeTruthy();

        // Fast-forward through 5s timeout
        act(() => {
            jest.advanceTimersByTime(5000);
        });

        expect(getByText('Too slow!')).toBeTruthy();
    });

    it('shows trophy if new high score is achieved', () => {
        mockGetHighScoresForUser.mockReturnValue(300); // Current high score

        // Mock Date.now for 250ms result
        jest.spyOn(Date, 'now')
            .mockReturnValueOnce(1000) // setStartTime
            .mockReturnValueOnce(1250); // finishTest

        const { getByText, getByTestId } = render(<ReactionTimeScreen />);
        const touchArea = getByTestId('main-touch-area');

        fireEvent.press(touchArea); // Start

        act(() => {
            jest.advanceTimersByTime(5000);
        });

        fireEvent.press(touchArea); // Finish

        expect(getByText('New Personal Best!')).toBeTruthy();
    });
});
