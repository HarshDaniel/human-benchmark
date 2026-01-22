import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Brain, Trophy, RotateCcw, AlertCircle } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

const GRID_SIZE = 4;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = 12;
const CELL_MARGIN = 4;
const GRID_WIDTH = Math.min(SCREEN_WIDTH - 40, 360);
const CELL_SIZE = Math.floor((GRID_WIDTH - (GRID_PADDING * 2) - (CELL_MARGIN * 8)) / 4);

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

    const animatedValues = useRef(Array(16).fill(0).map(() => new Animated.Value(0))).current;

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
        <View style={[styles.grid, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
            {Array(TOTAL_CELLS).fill(0).map((_, i) => {
                const opacity = animatedValues[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.2, 1]
                });
                const scale = animatedValues[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.05]
                });

                return (
                    <TouchableOpacity
                        key={i}
                        testID={`cell-${i}`}
                        activeOpacity={0.8}
                        onPress={() => handleCellPress(i)}
                        disabled={gameState !== 'playing'}
                        style={styles.cellWrapper}
                    >
                        <Animated.View
                            style={[
                                styles.cell,
                                {
                                    opacity,
                                    transform: [{ scale }],
                                    backgroundColor: activeCell === i ? '#fff' : colors.primary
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
                    <View style={styles.mainContent}>
                        <View style={styles.centerBox}>
                            <Brain size={80} color={colors.primary} />
                            <Text style={[styles.mainTitle, { color: colors.text }]}>Sequence Memory</Text>
                            <Text style={[styles.description, { color: colors.textSecondary }]}>Remember the pattern of flashing squares.</Text>
                            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={startGame}>
                                <Text style={styles.buttonText}>Start Game</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );
            case 'failed':
                return (
                    <View style={styles.mainContent}>
                        <View style={styles.centerBox}>
                            <AlertCircle size={80} color={colors.danger} />
                            <Text style={[styles.statusTitle, { color: colors.text }]}>Game Over!</Text>
                            <Text style={[styles.levelResult, { color: colors.textSecondary }]}>You reached Level {level - 1}</Text>
                            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={startGame}>
                                <RotateCcw size={20} color="#fff" style={{ marginRight: 8 }} />
                                <Text style={styles.buttonText}>Try Again</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );
            default:
                return (
                    <View style={styles.mainContent}>
                        <View style={styles.gameInfoContainer}>
                            <Text style={[styles.levelText, { color: colors.text }]}>Level: {level}</Text>
                        </View>

                        <View style={styles.gridContainer}>
                            {renderGrid()}
                        </View>

                        <View style={styles.hintContainer}>
                            <Text style={[styles.gameStateHint, { color: colors.textSecondary }]}>
                                {gameState === 'showing' ? 'Watch carefully...' : 'Your turn!'}
                            </Text>
                        </View>
                    </View>
                );
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity style={[styles.backButton, { backgroundColor: colors.card }]} onPress={() => router.back()}>
                    <ChevronLeft color={colors.text} size={24} />
                </TouchableOpacity>
                <View style={styles.headerStats}>
                    {highScore !== undefined && (
                        <View style={styles.statItem}>
                            <Trophy size={14} color="#fbbf24" />
                            <Text style={styles.statValue}>Best: {highScore} Level</Text>
                        </View>
                    )}
                </View>
            </View>

            {renderContent()}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        height: 60,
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
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.3)',
    },
    statValue: {
        color: '#fbbf24',
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 6,
    },
    mainContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 20,
    },
    centerBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    mainTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        marginTop: 24,
        textAlign: 'center',
    },
    description: {
        fontSize: 18,
        textAlign: 'center',
        marginTop: 12,
        lineHeight: 26,
    },
    statusTitle: {
        fontSize: 40,
        fontWeight: 'bold',
        marginTop: 24,
    },
    levelResult: {
        fontSize: 20,
        marginTop: 8,
        marginBottom: 20,
    },
    primaryButton: {
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 16,
        marginTop: 20,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    gameInfoContainer: {
        paddingTop: 20,
        alignItems: 'center',
    },
    levelText: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    gridContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    grid: {
        width: GRID_WIDTH,
        height: GRID_WIDTH,
        flexDirection: 'row',
        flexWrap: 'wrap',
        borderRadius: 24,
        padding: GRID_PADDING,
        alignContent: 'center',
        justifyContent: 'center',
    },
    cellWrapper: {
        width: CELL_SIZE,
        height: CELL_SIZE,
        margin: CELL_MARGIN,
    },
    cell: {
        flex: 1,
        borderRadius: 12,
    },
    hintContainer: {
        paddingBottom: 40,
        alignItems: 'center',
    },
    gameStateHint: {
        fontSize: 18,
        fontWeight: '600',
        letterSpacing: 2,
        textTransform: 'uppercase',
    },
});
