import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Zap, Timer, Trophy, RotateCcw, AlertCircle } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';

type GameState = 'waiting' | 'ready' | 'go' | 'result' | 'failed' | 'timeout';

export default function ReactionTimeScreen() {
    const [gameState, setGameState] = useState<GameState>('waiting');
    const [startTime, setStartTime] = useState<number>(0);
    const [reactionTime, setReactionTime] = useState<number | null>(null);
    const router = useRouter();
    const { saveScore, getHighScoresForUser } = useScores();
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
            case 'ready': return styles.ready;
            case 'go': return styles.go;
            case 'failed': return styles.failed;
            case 'timeout': return styles.failed; // Reuse failed color for timeout
            default: return styles.waiting;
        }
    };

    const renderContent = () => {
        switch (gameState) {
            case 'waiting':
                return (
                    <View style={styles.centerContent}>
                        <Zap size={80} color="#fff" />
                        <Text style={styles.mainTitle}>Reaction Time Test</Text>
                        <Text style={styles.description}>When the red box turns green, tap as quickly as you can.</Text>
                        <Text style={styles.tapPrompt}>Tap anywhere to start</Text>
                    </View>
                );
            case 'ready':
                return (
                    <View style={styles.centerContent}>
                        <Text style={styles.statusTitle}>Wait for green...</Text>
                    </View>
                );
            case 'go':
                return (
                    <View style={styles.centerContent}>
                        <Text style={styles.statusTitle}>TAP!</Text>
                    </View>
                );
            case 'result':
                return (
                    <View style={styles.centerContent}>
                        <Timer size={80} color="#fff" />
                        <Text style={styles.resultTime}>{reactionTime}ms</Text>
                        <Text style={styles.tapPrompt}>Tap to try again</Text>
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
                        <AlertCircle size={80} color="#fff" />
                        <Text style={styles.statusTitle}>Too soon!</Text>
                        <Text style={styles.tapPrompt}>Tap to try again</Text>
                    </View>
                );
            case 'timeout':
                return (
                    <View style={styles.centerContent}>
                        <AlertCircle size={80} color="#fff" />
                        <Text style={styles.statusTitle}>Too slow!</Text>
                        <Text style={styles.description}>You took longer than 5 seconds.</Text>
                        <Text style={styles.tapPrompt}>Tap to try again</Text>
                    </View>
                );
        }
    };

    return (
        <SafeAreaView style={[styles.container, getStyle()]}>
            <TouchableOpacity activeOpacity={1} style={styles.touchArea} onPress={handlePress}>
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <ChevronLeft color="#fff" size={24} />
                    </TouchableOpacity>
                    <View style={styles.headerStats}>
                        {highScore !== undefined && (
                            <View style={styles.statItem}>
                                <Trophy size={14} color="#94a3b8" />
                                <Text style={styles.statValue}>{highScore}ms</Text>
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
    waiting: {
        backgroundColor: '#2b87f4',
    },
    ready: {
        backgroundColor: '#ce2636',
    },
    go: {
        backgroundColor: '#4bdb6a',
    },
    failed: {
        backgroundColor: '#334155',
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
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerStats: {
        flexDirection: 'row',
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    statValue: {
        color: '#fff',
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
