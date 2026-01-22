import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Eye, Trophy, RotateCcw, AlertCircle, Check } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

const GRID_SIZE = 4;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = 12;
const CELL_MARGIN = 4;
const GRID_WIDTH = Math.min(SCREEN_WIDTH - 40, 360);
const CELL_SIZE = Math.floor((GRID_WIDTH - (GRID_PADDING * 2) - (CELL_MARGIN * 8)) / 4);
const SHOW_TIME = 2000; // Time to show pattern in ms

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

    const animatedValues = useRef(Array(16).fill(0).map(() => new Animated.Value(0))).current;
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
        // Cap at 12 squares max (out of 16 total) to keep game playable
        const numSquares = Math.min(currentLevel + 2, 12);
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
        if (isSquareHighlighted(index)) return '#fff'; // White for highlighted
        return colors.background; // Default background color for unselected
    };

    const renderGrid = () => (
        <View style={[styles.grid, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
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
                        style={styles.cellWrapper}
                    >
                        <Animated.View
                            style={[
                                styles.cell,
                                {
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
                    <View style={styles.mainContent}>
                        <View style={styles.centerBox}>
                            <Eye size={80} color={colors.primary} />
                            <Text style={[styles.mainTitle, { color: colors.text }]}>Visual Memory</Text>
                            <Text style={[styles.description, { color: colors.textSecondary }]}>Memorize the positions of the highlighted squares.</Text>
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
                            <Text style={[styles.levelResult, { color: colors.textSecondary }]}>You reached Level {level}</Text>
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
                            <Text style={[styles.levelText, { color: colors.text }]}>Level {level}</Text>
                            {gameState === 'correct' && (
                                <View style={[styles.correctBadge, { backgroundColor: colors.success + '20', borderColor: colors.success }]}>
                                    <Check size={16} color={colors.success} />
                                    <Text style={[styles.correctText, { color: colors.success }]}>Correct!</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.gridContainer}>
                            {renderGrid()}
                        </View>

                        <View style={styles.hintContainer}>
                            <Text style={[styles.gameStateHint, { color: colors.textSecondary }]}>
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
        shadowColor: '#10b981',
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
    correctBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        marginTop: 8,
        borderWidth: 1,
    },
    correctText: {
        fontWeight: 'bold',
        marginLeft: 6,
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
