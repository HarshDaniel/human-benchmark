import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import WelcomeScreen from '../(tabs)/index';

// Mock expo-router
jest.mock('expo-router', () => ({
    useRouter: () => ({
        push: jest.fn(),
    }),
}));

// Mock lucide-react-native
jest.mock('lucide-react-native', () => ({
    LogOut: 'LogOut',
    Zap: 'Zap',
    Brain: 'Brain',
    Eye: 'Eye',
    Type: 'Type',
    Trophy: 'Trophy',
    Clock: 'Clock',
}));

// Mock contexts
jest.mock('../../context/AuthContext', () => ({
    useAuth: () => ({
        user: 'TestUser',
        signOut: jest.fn(),
    }),
    AuthProvider: ({ children }: any) => children,
}));

jest.mock('../../context/ScoreContext', () => ({
    useScores: () => ({
        scores: [
            { gameId: 'reaction', score: 200, date: '2024-01-01' },
            { gameId: 'memory', score: 10, date: '2024-01-01' },
        ],
        getHighScoresForUser: jest.fn().mockReturnValue(100),
    }),
}));

jest.mock('../../context/ThemeContext', () => ({
    useTheme: () => ({
        colors: {
            background: '#000',
            text: '#fff',
            textSecondary: '#ccc',
            card: '#333',
            border: '#444',
            primary: 'blue',
        },
    }),
}));

// Mock native modules for LayoutAnimation
jest.mock('react-native', () => {
    const rn = jest.requireActual('react-native');
    rn.UIManager.setLayoutAnimationEnabledExperimental = jest.fn();
    return rn;
});

// Mock PerformanceGraph
jest.mock('../../components/PerformanceGraph', () => {
    const { View, Text, TouchableOpacity } = require('react-native');
    return function MockPerformanceGraph({ gameId, isCollapsed, onToggle }: any) {
        return (
            <View testID={`graph-${gameId}`}>
                <Text>{isCollapsed ? 'COLLAPSED' : 'EXPANDED'}</Text>
                <TouchableOpacity onPress={onToggle} testID={`toggle-${gameId}`}>
                    <Text>Toggle</Text>
                </TouchableOpacity>
            </View>
        );
    };
});

describe('WelcomeScreen Expand/Collapse', () => {
    it('renders and defaults to expanded', () => {
        const { getByTestId, getAllByText } = render(<WelcomeScreen />);
        expect(getAllByText('EXPANDED').length).toBeGreaterThan(0);
    });

    it('collapses all when Collapse All is pressed', () => {
        const { getByText, getAllByText } = render(<WelcomeScreen />);
        const collapseAllBtn = getByText('Collapse All');

        fireEvent.press(collapseAllBtn);

        expect(getAllByText('COLLAPSED').length).toBeGreaterThan(0);
    });

    it('expands all when Expand All is pressed', () => {
        const { getByText, getAllByText } = render(<WelcomeScreen />);
        const collapseAllBtn = getByText('Collapse All');
        const expandAllBtn = getByText('Expand All');

        // First collapse all to set state
        fireEvent.press(collapseAllBtn);
        expect(getAllByText('COLLAPSED').length).toBeGreaterThan(0);

        // Then expand all
        fireEvent.press(expandAllBtn);
        expect(getAllByText('EXPANDED').length).toBeGreaterThan(0);
    });

    it('toggles individual items', () => {
        const { getByTestId } = render(<WelcomeScreen />);
        const { getByText } = require('@testing-library/react-native').within(getByTestId('graph-reaction'));

        // Initially expanded
        expect(getByText('EXPANDED')).toBeTruthy();

        // Toggle 'reaction'
        const toggleBtn = getByTestId('toggle-reaction');
        fireEvent.press(toggleBtn);

        // Should be collapsed
        expect(getByText('COLLAPSED')).toBeTruthy();
    });
});
