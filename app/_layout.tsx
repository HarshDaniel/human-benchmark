import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import ErrorBoundary from '../components/ErrorBoundary';
import * as SplashScreen from 'expo-splash-screen';

import { ScoreProvider } from '../context/ScoreContext';

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

function AuthenticatedApp() {
    const { user, isLoading, isInitialized } = useAuth();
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
            router.replace('/(auth)/login');
        }
        // If user exists and in auth group, navigate to main app with animation
        else if (user && inAuthGroup) {
            router.replace('/(tabs)');
        }
    }, [user, segments, isNavigationReady, isInitialized, isLoading]);

    // Show loading indicator while checking auth or restoring session
    if (!isNavigationReady || !isInitialized) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={styles.loadingText}>Loading...</Text>
            </View>
        );
    }

    // Show loading indicator during sign in/sign up
    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={styles.loadingText}>Authenticating...</Text>
            </View>
        );
    }

    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
                animationDuration: 300,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0f172a' },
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
        </Stack>
    );
}

export default function RootLayout() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <ScoreProvider>
                    <ErrorBoundary>
                        <AuthenticatedApp />
                    </ErrorBoundary>
                </ScoreProvider>
            </AuthProvider>
        </QueryClientProvider>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#0f172a',
    },
    loadingText: {
        marginTop: 16,
        color: '#94a3b8',
        fontSize: 16,
    },
});

