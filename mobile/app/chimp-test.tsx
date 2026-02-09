import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Hash, Trophy, RotateCcw, AlertCircle } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

const GRID_SIZE = 6;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = 8;
const CELL_GAP = 2;
const GRID_WIDTH = Math.min(SCREEN_WIDTH - 32, 340);
const INNER_WIDTH = GRID_WIDTH - (GRID_PADDING * 2);
const TOTAL_GAP = CELL_GAP * (GRID_SIZE - 1);
const CELL_SIZE = Math.floor((INNER_WIDTH - TOTAL_GAP) / GRID_SIZE);

const STARTING_NUMBERS = 4;

type GameState = 'waiting' | 'playing' | 'hiding' | 'failed';

interface NumberCell {
    position: number; // index in the grid (0..35)
    value: number;    // the number displayed (1..N)
}

export default function ChimpTestScreen() {
    const [gameState, setGameState] = useState<GameState>('waiting');
    const [level, setLevel] = useState(1);
    const [cells, setCells] = useState<NumberCell[]>([]);
    const [nextExpected, setNextExpected] = useState(1);
    const [revealedCells, setRevealedCells] = useState<Set<number>>(new Set());
    const router = useRouter();
    const { saveScore, getHighScoresForUser } = useScores();
    const { colors, isDark } = useTheme();
    const highScore = getHighScoresForUser('chimp');

    const generateCells = useCallback((count: number): NumberCell[] => {
        const totalCells = TOTAL_CELLS;
        const positions: number[] = [];
        while (positions.length < count) {
            const pos = Math.floor(Math.random() * totalCells);
            if (!positions.includes(pos)) {
                positions.push(pos);
            }
        }
        return positions.map((pos, i) => ({
            position: pos,
            value: i + 1,
        }));
    }, []);

    const startGame = () => {
        setLevel(1);
        startLevel(1);
    };

    const startLevel = (currentLevel: number) => {
        const count = STARTING_NUMBERS + currentLevel - 1;
        const newCells = generateCells(count);
        setCells(newCells);
        setNextExpected(1);
        setRevealedCells(new Set());
        setGameState('playing');
    };

    const handleCellPress = (cell: NumberCell) => {
        if (gameState !== 'playing' && gameState !== 'hiding') return;

        if (cell.value === nextExpected) {
            const newRevealed = new Set(revealedCells);
            newRevealed.add(cell.position);
            setRevealedCells(newRevealed);

            // After tapping the first number, hide the rest
            if (nextExpected === 1 && gameState === 'playing') {
                setGameState('hiding');
            }

            const totalNumbers = cells.length;
            if (nextExpected === totalNumbers) {
                // Completed the level
                const nextLevel = level + 1;
                setLevel(nextLevel);
                startLevel(nextLevel);
            } else {
                setNextExpected(nextExpected + 1);
            }
        } else {
            // Wrong tap — game over
            endGame();
        }
    };

    const endGame = async () => {
        setGameState('failed');
        try {
            await saveScore('chimp', level);
        } catch (error) {
            console.error('Failed to save score:', error);
        }
    };

    const getCellByPosition = (pos: number): NumberCell | undefined => {
        return cells.find(c => c.position === pos);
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
                overflow: 'hidden',
            }}
        >
            {Array(TOTAL_CELLS).fill(0).map((_, i) => {
                const cell = getCellByPosition(i);
                const isRevealed = revealedCells.has(i);

                const emptyColor = isDark ? '#334155' : '#e2e8f0';

                if (!cell || isRevealed) {
                    return (
                        <View
                            key={i}
                            style={{
                                width: CELL_SIZE,
                                height: CELL_SIZE,
                                backgroundColor: emptyColor,
                                borderRadius: 4,
                            }}
                        />
                    );
                }

                const showNumber = gameState === 'playing'; // numbers visible before first tap
                const showBlank = gameState === 'hiding';   // hidden after first tap

                return (
                    <TouchableOpacity
                        key={i}
                        activeOpacity={0.7}
                        onPress={() => handleCellPress(cell)}
                        style={{
                            width: CELL_SIZE,
                            height: CELL_SIZE,
                            backgroundColor: '#ec4899',
                            borderRadius: 4,
                            justifyContent: 'center',
                            alignItems: 'center',
                        }}
                    >
                        {showNumber && (
                            <Text style={{
                                color: '#fff',
                                fontSize: CELL_SIZE * 0.45,
                                fontWeight: 'bold',
                            }}>
                                {cell.value}
                            </Text>
                        )}
                        {showBlank && (
                            <View />
                        )}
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
                            <Hash size={80} color="#ec4899" />
                            <Text style={{ color: colors.text }} className="text-3xl font-bold mt-6 text-center">
                                Chimp Test
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-lg text-center mt-3 leading-7">
                                Are you smarter than a chimpanzee?
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-sm text-center mt-2 leading-5">
                                Click the numbers in ascending order. After you click the first number, the rest will be hidden.
                            </Text>
                            <TouchableOpacity
                                style={{ backgroundColor: '#ec4899' }}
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
                                style={{ backgroundColor: '#ec4899' }}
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
                            <Text style={{ color: colors.textSecondary }} className="text-sm mt-1">
                                {STARTING_NUMBERS + level - 1} numbers
                            </Text>
                        </View>

                        <View className="flex-1 justify-center items-center">
                            {renderGrid()}
                        </View>

                        <View className="pb-10 items-center">
                            <Text style={{ color: colors.textSecondary }} className="text-lg font-semibold tracking-widest uppercase">
                                {gameState === 'playing'
                                    ? 'Tap number 1 to begin'
                                    : `Tap number ${nextExpected}`}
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
