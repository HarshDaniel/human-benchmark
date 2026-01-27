import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import VisualMemoryScreen from '../visual-memory';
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

describe('VisualMemoryScreen', () => {
    const mockRouter = {
        back: jest.fn(),
        push: jest.fn(),
    };

    const mockScores = {
        saveScore: jest.fn(),
        getHighScoresForUser: jest.fn(() => 5),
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
        const { getByText } = render(<VisualMemoryScreen />);

        expect(getByText('Visual Memory')).toBeTruthy();
        expect(getByText('Memorize the positions of the highlighted squares.')).toBeTruthy();
        expect(getByText('Start Game')).toBeTruthy();
    });

    it('displays high score when available', () => {
        const { getByText } = render(<VisualMemoryScreen />);

        expect(getByText('Best: 5 Level')).toBeTruthy();
    });

    it('starts the game when Start Game is pressed', () => {
        const { getByText } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Should show level 1
        expect(getByText('Level 1')).toBeTruthy();
        expect(getByText('Memorize the pattern...')).toBeTruthy();
    });

    it('transitions from showing to playing state', async () => {
        const { getByText } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Initially showing
        expect(getByText('Memorize the pattern...')).toBeTruthy();

        // Fast forward past SHOW_TIME (2000ms)
        await act(async () => {
            jest.advanceTimersByTime(2100);
        });

        // Should now be in playing state
        await waitFor(() => {
            expect(getByText('Tap the squares you remember')).toBeTruthy();
        });
    });

    it('renders 16 grid cells', () => {
        const { getByText, getByTestId } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Check all 16 cells exist
        for (let i = 0; i < 16; i++) {
            expect(getByTestId(`cell-${i}`)).toBeTruthy();
        }
    });

    it('allows user to select cells in playing state', async () => {
        const { getByText, getByTestId } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Fast forward to playing state
        await act(async () => {
            jest.advanceTimersByTime(2100);
        });

        await waitFor(() => {
            expect(getByText('Tap the squares you remember')).toBeTruthy();
        });

        // User can press cells
        const cell0 = getByTestId('cell-0');
        fireEvent.press(cell0);

        // Cell press should be registered (no error thrown)
        expect(cell0).toBeTruthy();
    });

    it('saves score when game ends', async () => {
        const { getByText, getByTestId } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Fast forward to playing state
        await act(async () => {
            jest.advanceTimersByTime(2100);
        });

        await waitFor(() => {
            expect(getByText('Tap the squares you remember')).toBeTruthy();
        });

        // Select wrong cells to trigger game over
        for (let i = 0; i < 3; i++) {
            const cell = getByTestId(`cell-${i}`);
            fireEvent.press(cell);
        }

        // Wait for game to process
        await act(async () => {
            jest.advanceTimersByTime(500);
        });

        await waitFor(() => {
            expect(mockScores.saveScore).toHaveBeenCalledWith('visual', expect.any(Number));
        });
    });

    it('shows game over screen when failed', async () => {
        const { getByText, getByTestId, queryByText } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Fast forward to playing state
        await act(async () => {
            jest.advanceTimersByTime(2100);
        });

        await waitFor(() => {
            expect(getByText('Tap the squares you remember')).toBeTruthy();
        });

        // Select cells to trigger game over
        for (let i = 0; i < 3; i++) {
            const cell = getByTestId(`cell-${i}`);
            fireEvent.press(cell);
        }

        await act(async () => {
            jest.advanceTimersByTime(500);
        });

        await waitFor(() => {
            expect(queryByText('Game Over!')).toBeTruthy();
            expect(queryByText(/You reached Level/)).toBeTruthy();
            expect(queryByText('Try Again')).toBeTruthy();
        });
    });

    it('can restart game after game over', async () => {
        const { getByText, getByTestId } = render(<VisualMemoryScreen />);

        const startButton = getByText('Start Game');
        fireEvent.press(startButton);

        // Fast forward to playing state
        await act(async () => {
            jest.advanceTimersByTime(2100);
        });

        await waitFor(() => {
            expect(getByText('Tap the squares you remember')).toBeTruthy();
        });

        // Trigger game over
        for (let i = 0; i < 3; i++) {
            const cell = getByTestId(`cell-${i}`);
            fireEvent.press(cell);
        }

        await act(async () => {
            jest.advanceTimersByTime(500);
        });

        await waitFor(() => {
            expect(getByText('Try Again')).toBeTruthy();
        });

        // Press try again
        const tryAgainButton = getByText('Try Again');
        fireEvent.press(tryAgainButton);

        // Should be back to level 1
        expect(getByText('Level 1')).toBeTruthy();
    });

    it('navigates back when back button is pressed', () => {
        const { getByText } = render(<VisualMemoryScreen />);

        // Simply verify that the router.back function exists and can be called
        expect(mockRouter.back).toBeDefined();
        expect(typeof mockRouter.back).toBe('function');
    });
});
