import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Zap, Timer, Trophy, RotateCcw, AlertCircle } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

type GameState = 'waiting' | 'ready' | 'go' | 'result' | 'failed' | 'timeout';

export default function ReactionTimeScreen() {
    const [gameState, setGameState] = useState<GameState>('waiting');
    const [startTime, setStartTime] = useState<number>(0);
    const [reactionTime, setReactionTime] = useState<number | null>(null);
    const router = useRouter();
    const { saveScore, getHighScoresForUser } = useScores();
    const { colors, isDark } = useTheme();
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    const highScore = getHighScoresForUser('reaction');

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    const handlePress = () => {
        if (gameState === 'waiting' || gameState === 'result' || gameState === 'failed' || gameState === 'timeout') {
            startTest();
        } else if (gameState === 'ready') {
            tooSoon();
        } else if (gameState === 'go') {
            finishTest();
        }
    };

    const startTest = () => {
        setGameState('ready');
        setReactionTime(null);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        const delay = Math.floor(Math.random() * 3000) + 2000; // 2-5 seconds
        timerRef.current = setTimeout(() => {
            setGameState('go');
            setStartTime(Date.now());

            // Start 5-second timeout
            timeoutRef.current = setTimeout(() => {
                setGameState('timeout');
            }, 5000);
        }, delay);
    };

    const tooSoon = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setGameState('failed');
    };

    const finishTest = () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        const endTime = Date.now();
        const time = endTime - startTime;
        setReactionTime(time);
        setGameState('result');
        saveScore('reaction', time);
    };

    const getStyle = () => {
        switch (gameState) {
            case 'ready': return { backgroundColor: colors.danger };
            case 'go': return { backgroundColor: colors.success };
            case 'failed': return { backgroundColor: colors.card };
            case 'timeout': return { backgroundColor: colors.card };
            case 'result': return { backgroundColor: colors.background };
            default: return { backgroundColor: colors.primary };
        }
    };

    const renderContent = () => {
        const textColor = (gameState === 'result' || gameState === 'failed' || gameState === 'timeout') ? colors.text : '#fff';
        const subTextColor = (gameState === 'result' || gameState === 'failed' || gameState === 'timeout') ? colors.textSecondary : 'rgba(255,255,255,0.9)';
        const iconColor = (gameState === 'result' || gameState === 'failed' || gameState === 'timeout') ? colors.text : '#fff';

        switch (gameState) {
            case 'waiting':
                return (
                    <View style={styles.centerContent}>
                        <Zap size={80} color={iconColor} />
                        <Text style={[styles.mainTitle, { color: textColor }]}>Reaction Time Test</Text>
                        <Text style={[styles.description, { color: subTextColor }]}>When the red box turns green, tap as quickly as you can.</Text>
                        <Text style={[styles.tapPrompt, { color: subTextColor }]}>Tap anywhere to start</Text>
                    </View>
                );
            case 'ready':
                return (
                    <View style={styles.centerContent}>
                        <Text style={[styles.statusTitle, { color: '#fff' }]}>Wait for green...</Text>
                    </View>
                );
            case 'go':
                return (
                    <View style={styles.centerContent}>
                        <Text style={[styles.statusTitle, { color: '#fff' }]}>TAP!</Text>
                    </View>
                );
            case 'result':
                return (
                    <View style={styles.centerContent}>
                        <Timer size={80} color={colors.primary} />
                        <Text style={[styles.resultTime, { color: colors.text }]}>{reactionTime}ms</Text>
                        <Text style={[styles.tapPrompt, { color: colors.textSecondary }]}>Tap to try again</Text>
                        {highScore && reactionTime && reactionTime <= highScore && (
                            <View style={styles.highScoreBadge}>
                                <Trophy size={16} color="#fbbf24" />
                                <Text style={styles.highScoreText}>New Personal Best!</Text>
                            </View>
                        )}
                    </View>
                );
            case 'failed':
                return (
                    <View style={styles.centerContent}>
                        <AlertCircle size={80} color={colors.danger} />
                        <Text style={[styles.statusTitle, { color: colors.text }]}>Too soon!</Text>
                        <Text style={[styles.tapPrompt, { color: colors.textSecondary }]}>Tap to try again</Text>
                    </View>
                );
            case 'timeout':
                return (
                    <View style={styles.centerContent}>
                        <AlertCircle size={80} color={colors.danger} />
                        <Text style={[styles.statusTitle, { color: colors.text }]}>Too slow!</Text>
                        <Text style={[styles.description, { color: colors.textSecondary }]}>You took longer than 5 seconds.</Text>
                        <Text style={[styles.tapPrompt, { color: colors.textSecondary }]}>Tap to try again</Text>
                    </View>
                );
        }
    };

    return (
        <SafeAreaView style={[styles.container, getStyle()]}>
            <TouchableOpacity activeOpacity={1} style={styles.touchArea} onPress={handlePress}>
                <View style={styles.header}>
                    <TouchableOpacity style={[styles.backButton, { backgroundColor: colors.background + '40' }]} onPress={() => router.back()}>
                        <ChevronLeft color={gameState === 'result' || gameState === 'failed' || gameState === 'timeout' ? colors.text : '#fff'} size={24} />
                    </TouchableOpacity>
                    <View style={styles.headerStats}>
                        {highScore !== undefined && (
                            <View style={[styles.statItem, { backgroundColor: colors.background + '40' }]}>
                                <Trophy size={14} color={gameState === 'result' || gameState === 'failed' || gameState === 'timeout' ? colors.text : '#fff'} />
                                <Text style={[styles.statValue, { color: gameState === 'result' || gameState === 'failed' || gameState === 'timeout' ? colors.text : '#fff' }]}>{highScore}ms</Text>
                            </View>
                        )}
                    </View>
                </View>

                {renderContent()}
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    touchArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'android' ? 40 : 10,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerStats: {
        flexDirection: 'row',
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    statValue: {
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 6,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    mainTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 24,
        textAlign: 'center',
    },
    description: {
        fontSize: 18,
        color: 'rgba(255,255,255,0.9)',
        textAlign: 'center',
        marginTop: 12,
        lineHeight: 26,
    },
    tapPrompt: {
        fontSize: 16,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.7)',
        marginTop: 40,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    statusTitle: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    resultTime: {
        fontSize: 64,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 16,
    },
    highScoreBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(251, 191, 36, 0.2)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        marginTop: 20,
        borderWidth: 1,
        borderColor: '#fbbf24',
    },
    highScoreText: {
        color: '#fbbf24',
        fontWeight: 'bold',
        marginLeft: 8,
    }
});
