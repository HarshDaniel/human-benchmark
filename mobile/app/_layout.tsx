import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, LogBox } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import ErrorBoundary from '../components/ErrorBoundary';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { ScoreProvider } from '../context/ScoreContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { AlertProvider } from '../context/AlertContext';

// Suppress known warnings
LogBox.ignoreLogs([
    'setLayoutAnimationEnabledExperimental is currently a no-op',
]);

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, persister } from '../utils/queryClient';

function AuthenticatedApp() {
    const { user, isLoading, isInitialized } = useAuth();
    const { colors, isDark } = useTheme();
    const segments = useSegments();
    const router = useRouter();
    const navigationState = useRootNavigationState();
    const [isNavigationReady, setIsNavigationReady] = useState(false);

    useEffect(() => {
        if (navigationState?.key) {
            setIsNavigationReady(true);
            SplashScreen.hideAsync();
        }
    }, [navigationState?.key]);

    // Handle auth state changes with animated navigation
    useEffect(() => {
        if (!isNavigationReady || !isInitialized || isLoading) return;

        const inAuthGroup = segments?.[0] === '(auth)';

        // If no user and not in auth group, navigate to login with animation
        if (!user && !inAuthGroup) {
            router.replace('/(auth)/welcome');
        }
        // If user exists and in auth group, navigate to main app with animation
        else if (user && inAuthGroup) {
            router.replace('/(tabs)');
        }
    }, [user, segments, isNavigationReady, isInitialized, isLoading]);

    // Show loading indicator while checking auth or restoring session
    if (!isNavigationReady || !isInitialized) {
        return (
            <View style={{ backgroundColor: colors.background }} className="flex-1 justify-center items-center">
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ color: colors.textSecondary }} className="mt-4 text-base">Loading...</Text>
            </View>
        );
    }

    // Show loading indicator during sign in/sign up
    if (isLoading) {
        return (
            <View style={{ backgroundColor: colors.background }} className="flex-1 justify-center items-center">
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ color: colors.textSecondary }} className="mt-4 text-base">Authenticating...</Text>
            </View>
        );
    }

    return (
        <>
            <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.background} />
            <Stack
                screenOptions={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    animationDuration: 300,
                    gestureEnabled: true,
                    gestureDirection: 'horizontal',
                    contentStyle: { backgroundColor: colors.background },
                }}
            >
                <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
                <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                <Stack.Screen
                    name="reaction-time"
                    options={{
                        animation: 'slide_from_bottom',
                        presentation: 'card',
                    }}
                />
                <Stack.Screen
                    name="memory-test"
                    options={{
                        animation: 'slide_from_bottom',
                        presentation: 'card',
                    }}
                />
                <Stack.Screen
                    name="visual-memory"
                    options={{
                        animation: 'slide_from_bottom',
                        presentation: 'card',
                    }}
                />
                <Stack.Screen
                    name="typing-test"
                    options={{
                        animation: 'slide_from_bottom',
                        presentation: 'card',
                    }}
                />
                <Stack.Screen
                    name="chimp-test"
                    options={{
                        animation: 'slide_from_bottom',
                        presentation: 'card',
                    }}
                />
            </Stack>
        </>
    );
}

export default function RootLayout() {
    return (
        <PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
            <ThemeProvider>
                <AlertProvider>
                    <AuthProvider>
                        <ScoreProvider>
                            <ErrorBoundary>
                                <AuthenticatedApp />
                            </ErrorBoundary>
                        </ScoreProvider>
                    </AuthProvider>
                </AlertProvider>
            </ThemeProvider>
        </PersistQueryClientProvider>
    );
}
