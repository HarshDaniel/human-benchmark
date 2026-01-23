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
                    <View className="flex-1 justify-center items-center px-10">
                        <Zap size={80} color={iconColor} />
                        <Text style={{ color: textColor }} className="text-3xl font-bold mt-6 text-center">
                            Reaction Time Test
                        </Text>
                        <Text style={{ color: subTextColor }} className="text-lg text-center mt-3 leading-7">
                            When the red box turns green, tap as quickly as you can.
                        </Text>
                        <Text style={{ color: subTextColor }} className="text-base font-semibold mt-10 uppercase tracking-widest">
                            Tap anywhere to start
                        </Text>
                    </View>
                );
            case 'ready':
                return (
                    <View className="flex-1 justify-center items-center px-10">
                        <Text className="text-5xl font-bold text-white text-center">Wait for green...</Text>
                    </View>
                );
            case 'go':
                return (
                    <View className="flex-1 justify-center items-center px-10">
                        <Text className="text-5xl font-bold text-white text-center">TAP!</Text>
                    </View>
                );
            case 'result':
                return (
                    <View className="flex-1 justify-center items-center px-10">
                        <Timer size={80} color={colors.primary} />
                        <Text style={{ color: colors.text }} className="text-[64px] font-bold mt-4">
                            {reactionTime}ms
                        </Text>
                        <Text style={{ color: colors.textSecondary }} className="text-base font-semibold mt-10 uppercase tracking-widest">
                            Tap to try again
                        </Text>
                        {highScore && reactionTime && reactionTime <= highScore && (
                            <View className="flex-row items-center bg-yellow-500/20 px-3 py-1.5 rounded-xl mt-5 border border-yellow-500">
                                <Trophy size={16} color="#fbbf24" />
                                <Text className="text-yellow-500 font-bold ml-2">New Personal Best!</Text>
                            </View>
                        )}
                    </View>
                );
            case 'failed':
                return (
                    <View className="flex-1 justify-center items-center px-10">
                        <AlertCircle size={80} color={colors.danger} />
                        <Text style={{ color: colors.text }} className="text-5xl font-bold text-center">
                            Too soon!
                        </Text>
                        <Text style={{ color: colors.textSecondary }} className="text-base font-semibold mt-10 uppercase tracking-widest">
                            Tap to try again
                        </Text>
                    </View>
                );
            case 'timeout':
                return (
                    <View className="flex-1 justify-center items-center px-10">
                        <AlertCircle size={80} color={colors.danger} />
                        <Text style={{ color: colors.text }} className="text-5xl font-bold text-center">
                            Too slow!
                        </Text>
                        <Text style={{ color: colors.textSecondary }} className="text-lg text-center mt-3 leading-7">
                            You took longer than 5 seconds.
                        </Text>
                        <Text style={{ color: colors.textSecondary }} className="text-base font-semibold mt-10 uppercase tracking-widest">
                            Tap to try again
                        </Text>
                    </View>
                );
        }
    };

    return (
        <SafeAreaView style={getStyle()} className="flex-1">
            <TouchableOpacity testID="main-touch-area" activeOpacity={1} className="flex-1" onPress={handlePress}>
                <View className={`flex-row justify-between items-center px-4 ${Platform.OS === 'android' ? 'pt-10' : 'pt-2.5'}`}>
                    <TouchableOpacity
                        style={{ backgroundColor: colors.background + '40' }}
                        className="w-10 h-10 rounded-full justify-center items-center"
                        onPress={() => router.back()}
                    >
                        <ChevronLeft color={gameState === 'result' || gameState === 'failed' || gameState === 'timeout' ? colors.text : '#fff'} size={24} />
                    </TouchableOpacity>
                    <View className="flex-row">
                        {highScore !== undefined && (
                            <View style={{ backgroundColor: colors.background + '40' }} className="flex-row items-center px-3 py-1.5 rounded-2xl">
                                <Trophy size={14} color={gameState === 'result' || gameState === 'failed' || gameState === 'timeout' ? colors.text : '#fff'} />
                                <Text
                                    style={{ color: gameState === 'result' || gameState === 'failed' || gameState === 'timeout' ? colors.text : '#fff' }}
                                    className="text-sm font-bold ml-1.5"
                                >
                                    {highScore}ms
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                {renderContent()}
            </TouchableOpacity>
        </SafeAreaView>
    );
}
