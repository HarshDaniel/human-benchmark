import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Brain, Trophy, RotateCcw, AlertCircle } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

const GRID_SIZE = 6;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = 8;
const CELL_GAP = 2;
const GRID_WIDTH = Math.min(SCREEN_WIDTH - 32, 340);
// Available space inside grid after padding
const INNER_WIDTH = GRID_WIDTH - (GRID_PADDING * 2);
// Total gap space: (GRID_SIZE-1) gaps between cells
const TOTAL_GAP = CELL_GAP * (GRID_SIZE - 1);
// Cell size = (inner width - total gaps) / number of cells
const CELL_SIZE = Math.floor((INNER_WIDTH - TOTAL_GAP) / GRID_SIZE);

type GameState = 'waiting' | 'showing' | 'playing' | 'failed';

export default function MemoryTestScreen() {
    const [gameState, setGameState] = useState<GameState>('waiting');
    const [sequence, setSequence] = useState<number[]>([]);
    const [userSequence, setUserSequence] = useState<number[]>([]);
    const [level, setLevel] = useState(1);
    const [activeCell, setActiveCell] = useState<number | null>(null);
    const router = useRouter();
    const { saveScore, getHighScoresForUser } = useScores();
    const { colors, isDark } = useTheme();
    const highScore = getHighScoresForUser('memory');

    const animatedValues = useRef(Array(TOTAL_CELLS).fill(0).map(() => new Animated.Value(0))).current;

    const flashCell = useCallback((index: number) => {
        setActiveCell(index);
        Animated.sequence([
            Animated.timing(animatedValues[index], {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(animatedValues[index], {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            })
        ]).start(() => {
            setActiveCell(null);
        });
    }, [animatedValues]);

    const playSequence = useCallback((seq: number[]) => {
        setGameState('showing');

        let i = 0;
        const showNext = () => {
            if (i >= seq.length) {
                setGameState('playing');
                setUserSequence([]);
                return;
            }

            flashCell(seq[i]);
            i++;
            setTimeout(showNext, 600);
        };

        setTimeout(showNext, 800);
    }, [flashCell]);

    const startNextLevel = useCallback((currentSequence: number[]) => {
        const nextCell = Math.floor(Math.random() * TOTAL_CELLS);
        const newSequence = [...currentSequence, nextCell];
        setSequence(newSequence);
        setLevel(newSequence.length);
        playSequence(newSequence);
    }, [playSequence]);

    const startGame = () => {
        setLevel(1);
        setSequence([]);
        setUserSequence([]);
        startNextLevel([]);
    };

    const handleCellPress = (index: number) => {
        if (gameState !== 'playing') return;

        flashCell(index);
        const nextUserSequence = [...userSequence, index];
        setUserSequence(nextUserSequence);

        // Check if correct
        if (index !== sequence[userSequence.length]) {
            endGame();
            return;
        }

        // Check if finished sequence
        if (nextUserSequence.length === sequence.length) {
            setTimeout(() => {
                startNextLevel(sequence);
            }, 500);
        }
    };

    const endGame = () => {
        setGameState('failed');
        saveScore('memory', level - 1);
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
                    outputRange: [1, 1.05]
                });

                // Theme-aware cell color
                const cellColor = activeCell === i
                    ? colors.primary  // Highlighted cell
                    : (isDark ? '#334155' : '#e2e8f0'); // Base cell color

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
                                    transform: [{ scale }],
                                    backgroundColor: cellColor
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
                            <Brain size={80} color={colors.primary} />
                            <Text style={{ color: colors.text }} className="text-3xl font-bold mt-6 text-center">
                                Sequence Memory
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-lg text-center mt-3 leading-7">
                                Remember the pattern of flashing squares.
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
                                You reached Level {level - 1}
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
                                Level: {level}
                            </Text>
                        </View>

                        <View className="flex-1 justify-center items-center">
                            {renderGrid()}
                        </View>

                        <View className="pb-10 items-center">
                            <Text style={{ color: colors.textSecondary }} className="text-lg font-semibold tracking-widest uppercase">
                                {gameState === 'showing' ? 'Watch carefully...' : 'Your turn!'}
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
