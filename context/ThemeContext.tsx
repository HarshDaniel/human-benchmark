import React, { createContext, useContext, useState, useEffect } from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../constants/Colors';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
    themeMode: ThemeMode;
    setThemeMode: (mode: ThemeMode) => Promise<void>;
    colors: typeof Colors.light;
    isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@human_benchmark_theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [systemColorScheme, setSystemColorScheme] = useState<ColorSchemeName>(
        Appearance.getColorScheme()
    );
    const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
    const [isInitialized, setIsInitialized] = useState(false);

    // Listen for system theme changes
    useEffect(() => {
        const subscription = Appearance.addChangeListener(({ colorScheme }) => {
            console.log('System theme changed to:', colorScheme);
            setSystemColorScheme(colorScheme);
        });

        return () => subscription.remove();
    }, []);

    useEffect(() => {
        loadThemePreference();
    }, []);

    const loadThemePreference = async () => {
        try {
            const storedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
                setThemeModeState(storedTheme);
            }
        } catch (error) {
            console.error('Failed to load theme preference:', error);
        } finally {
            setIsInitialized(true);
        }
    };

    const setThemeMode = async (mode: ThemeMode) => {
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
            setThemeModeState(mode);
        } catch (error) {
            console.error('Failed to save theme preference:', error);
        }
    };

    // Determine the active color scheme
    const getActiveColorScheme = (): 'light' | 'dark' => {
        if (themeMode === 'system') {
            // Default to 'light' if system returns null
            return systemColorScheme === 'dark' ? 'dark' : 'light';
        }
        return themeMode;
    };

    const activeColorScheme = getActiveColorScheme();
    const isDark = activeColorScheme === 'dark';
    const colors = isDark ? Colors.dark : Colors.light;

    if (!isInitialized) {
        return null;
    }

    return (
        <ThemeContext.Provider value={{ themeMode, setThemeMode, colors, isDark }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
