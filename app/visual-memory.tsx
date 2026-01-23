import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Eye, Trophy, RotateCcw, AlertCircle, Check } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

const GRID_SIZE = 10;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = 8;
const CELL_GAP = 2;
const GRID_WIDTH = Math.min(SCREEN_WIDTH - 32, 340);
// Available space inside grid after padding
const INNER_WIDTH = GRID_WIDTH - (GRID_PADDING * 2);
// Total gap space: (10-1) gaps between cells
const TOTAL_GAP = CELL_GAP * (GRID_SIZE - 1);
// Cell size = (inner width - total gaps) / number of cells
const CELL_SIZE = Math.floor((INNER_WIDTH - TOTAL_GAP) / GRID_SIZE);
const SHOW_TIME = 3000; // Time to show pattern in ms (increased for 10x10)

type GameState = 'waiting' | 'showing' | 'playing' | 'correct' | 'failed';

export default function VisualMemoryScreen() {
    const [gameState, setGameState] = useState<GameState>('waiting');
    const [pattern, setPattern] = useState<number[]>([]);
    const [userPattern, setUserPattern] = useState<number[]>([]);
    const [level, setLevel] = useState(1);
    const router = useRouter();
    const { saveScore, getHighScoresForUser } = useScores();
    const { colors, isDark } = useTheme();
    const highScore = getHighScoresForUser('visual');

    const animatedValues = useRef(Array(TOTAL_CELLS).fill(0).map(() => new Animated.Value(0))).current;
    const showTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const nextLevelTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isCheckingRef = useRef(false);

    // Cleanup timeouts on unmount
    useEffect(() => {
        return () => {
            if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current);
            if (nextLevelTimeoutRef.current) clearTimeout(nextLevelTimeoutRef.current);
        };
    }, []);

    const generatePattern = useCallback((numSquares: number): number[] => {
        const squares: number[] = [];
        while (squares.length < numSquares) {
            const randomSquare = Math.floor(Math.random() * TOTAL_CELLS);
            if (!squares.includes(randomSquare)) {
                squares.push(randomSquare);
            }
        }
        return squares;
    }, []);

    const startGame = () => {
        // Clear any existing timeouts
        if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current);
        if (nextLevelTimeoutRef.current) clearTimeout(nextLevelTimeoutRef.current);
        isCheckingRef.current = false;

        setLevel(1);
        startLevel(1);
    };

    const startLevel = (currentLevel: number) => {
        // Cap at 50 squares max (out of 100 total) to keep game playable
        const numSquares = Math.min(currentLevel + 2, 50);
        const newPattern = generatePattern(numSquares);
        setPattern(newPattern);
        setUserPattern([]);
        setGameState('showing');
        isCheckingRef.current = false;

        // Show pattern for SHOW_TIME, then hide
        if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current);
        showTimeoutRef.current = setTimeout(() => {
            setGameState('playing');
        }, SHOW_TIME);
    };

    const handleCellPress = (index: number) => {
        if (gameState !== 'playing' || isCheckingRef.current) return;

        const newUserPattern = [...userPattern, index];
        setUserPattern(newUserPattern);

        // Animate the cell
        Animated.sequence([
            Animated.timing(animatedValues[index], {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.timing(animatedValues[index], {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            })
        ]).start();

        // Check if user has selected all required squares
        if (newUserPattern.length === pattern.length) {
            checkPattern(newUserPattern);
        }
    };

    const checkPattern = (userPat: number[]) => {
        if (isCheckingRef.current) return;
        isCheckingRef.current = true;

        // Check if all selected squares are in the pattern
        const isCorrect = userPat.every(square => pattern.includes(square)) &&
            userPat.length === pattern.length;

        if (isCorrect) {
            setGameState('correct');
            if (nextLevelTimeoutRef.current) clearTimeout(nextLevelTimeoutRef.current);
            nextLevelTimeoutRef.current = setTimeout(() => {
                setLevel(level + 1);
                startLevel(level + 1);
            }, 1000);
        } else {
            endGame();
        }
    };

    const endGame = async () => {
        setGameState('failed');
        try {
            await saveScore('visual', level);
        } catch (error) {
            console.error('Failed to save score:', error);
        } finally {
            isCheckingRef.current = false;
        }
    };

    const isSquareHighlighted = (index: number): boolean => {
        if (gameState === 'showing') {
            return pattern.includes(index);
        } else if (gameState === 'playing' || gameState === 'correct' || gameState === 'failed') {
            return userPattern.includes(index);
        }
        return false;
    };

    const isSquareCorrect = (index: number): boolean => {
        return gameState === 'correct' && pattern.includes(index);
    };

    const isSquareWrong = (index: number): boolean => {
        return gameState === 'failed' && userPattern.includes(index) && !pattern.includes(index);
    };

    const getSquareColor = (index: number): string => {
        if (isSquareCorrect(index)) return colors.success; // Green for correct
        if (isSquareWrong(index)) return colors.danger; // Red for wrong
        if (isSquareHighlighted(index)) return colors.primary; // Primary for highlighted
        return isDark ? '#334155' : '#e2e8f0'; // Subtle contrast for unselected cells
    };

    const renderGrid = () => (
        <View
            style={{
                width: GRID_WIDTH,
                height: GRID_WIDTH,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                alignSelf: 'center',
                padding: GRID_PADDING,
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: CELL_GAP,
                borderRadius: 16,
                overflow: 'hidden'
            }}
        >
            {Array(TOTAL_CELLS).fill(0).map((_, i) => {
                const scale = animatedValues[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0.95]
                });

                return (
                    <TouchableOpacity
                        key={i}
                        testID={`cell-${i}`}
                        activeOpacity={0.8}
                        onPress={() => handleCellPress(i)}
                        disabled={gameState !== 'playing'}
                        style={{ width: CELL_SIZE, height: CELL_SIZE }}
                    >
                        <Animated.View
                            style={[
                                {
                                    flex: 1,
                                    borderRadius: 4,
                                    backgroundColor: getSquareColor(i),
                                    transform: [{ scale }],
                                }
                            ]}
                        />
                    </TouchableOpacity>
                );
            })}
        </View>
    );

    const renderContent = () => {
        switch (gameState) {
            case 'waiting':
                return (
                    <View className="flex-1 items-center justify-between py-5">
                        <View className="flex-1 justify-center items-center px-10">
                            <Eye size={80} color={colors.primary} />
                            <Text style={{ color: colors.text }} className="text-3xl font-bold mt-6 text-center">
                                Visual Memory
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-lg text-center mt-3 leading-7">
                                Memorize the positions of the highlighted squares.
                            </Text>
                            <TouchableOpacity
                                style={{ backgroundColor: colors.primary }}
                                className="px-8 py-4 rounded-xl mt-5 flex-row items-center shadow-lg elevation-4"
                                onPress={startGame}
                            >
                                <Text className="text-white text-lg font-bold">Start Game</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );
            case 'failed':
                return (
                    <View className="flex-1 items-center justify-between py-5">
                        <View className="flex-1 justify-center items-center px-10">
                            <AlertCircle size={80} color={colors.danger} />
                            <Text style={{ color: colors.text }} className="text-[40px] font-bold mt-6">
                                Game Over!
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-xl mt-2 mb-5">
                                You reached Level {level}
                            </Text>
                            <TouchableOpacity
                                style={{ backgroundColor: colors.primary }}
                                className="px-8 py-4 rounded-xl mt-5 flex-row items-center shadow-lg elevation-4"
                                onPress={startGame}
                            >
                                <RotateCcw size={20} color="#fff" style={{ marginRight: 8 }} />
                                <Text className="text-white text-lg font-bold">Try Again</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );
            default:
                return (
                    <View className="flex-1 items-center justify-between py-5">
                        <View className="pt-5 items-center">
                            <Text style={{ color: colors.text }} className="text-3xl font-bold">
                                Level {level}
                            </Text>
                            {gameState === 'correct' && (
                                <View style={{ backgroundColor: colors.success + '20', borderColor: colors.success }} className="flex-row items-center px-3 py-1.5 rounded-xl mt-2 border">
                                    <Check size={16} color={colors.success} />
                                    <Text style={{ color: colors.success }} className="font-bold ml-1.5">Correct!</Text>
                                </View>
                            )}
                        </View>

                        <View className="flex-1 justify-center items-center">
                            {renderGrid()}
                        </View>

                        <View className="pb-10 items-center">
                            <Text style={{ color: colors.textSecondary }} className="text-lg font-semibold tracking-widest uppercase">
                                {gameState === 'showing' ? 'Memorize the pattern...' :
                                    gameState === 'correct' ? 'Great job!' :
                                        'Tap the squares you remember'}
                            </Text>
                        </View>
                    </View>
                );
        }
    };

    return (
        <SafeAreaView style={{ backgroundColor: colors.background }} className="flex-1">
            <View className="flex-row justify-between items-center px-5 h-[60px]">
                <TouchableOpacity
                    style={{ backgroundColor: colors.card }}
                    className="w-10 h-10 rounded-full justify-center items-center"
                    onPress={() => router.back()}
                >
                    <ChevronLeft color={colors.text} size={24} />
                </TouchableOpacity>
                <View className="flex-row">
                    {highScore !== undefined && (
                        <View className="flex-row items-center bg-yellow-500/10 px-3 py-1.5 rounded-2xl border border-yellow-500/30">
                            <Trophy size={14} color="#fbbf24" />
                            <Text className="text-yellow-500 text-sm font-bold ml-1.5">Best: {highScore} Level</Text>
                        </View>
                    )}
                </View>
            </View>

            {renderContent()}
        </SafeAreaView>
    );
}
