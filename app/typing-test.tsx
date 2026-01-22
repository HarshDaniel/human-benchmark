import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Type, Trophy, RotateCcw, Clock } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

const SCREEN_WIDTH = Dimensions.get('window').width;
const TEST_DURATION = 30; // seconds

// Common words for typing test
const WORD_LIST = [
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'I',
    'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
    'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
    'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
    'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
    'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
    'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other',
    'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
    'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
    'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us'
];

type GameState = 'waiting' | 'countdown' | 'playing' | 'result';

export default function TypingTestScreen() {
    const [gameState, setGameState] = useState<GameState>('waiting');
    const [words, setWords] = useState<string[]>([]);
    const [currentWordIndex, setCurrentWordIndex] = useState(0);
    const [inputValue, setInputValue] = useState('');
    const [correctWords, setCorrectWords] = useState(0);
    const [incorrectWords, setIncorrectWords] = useState(0);
    const [timeLeft, setTimeLeft] = useState(TEST_DURATION);
    const [countdown, setCountdown] = useState(3);
    const [wpm, setWpm] = useState(0);
    const [accuracy, setAccuracy] = useState(100);

    const router = useRouter();
    const { saveScore, getHighScoresForUser } = useScores();
    const { colors, isDark } = useTheme();
    const highScore = getHighScoresForUser('typing');

    const inputRef = useRef<TextInput>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const countdownRef = useRef<NodeJS.Timeout | null>(null);
    const gameEndedRef = useRef(false);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (countdownRef.current) clearInterval(countdownRef.current);
        };
    }, []);

    // Watch for timer end - use setTimeout to defer state updates
    useEffect(() => {
        if (gameState === 'playing' && timeLeft === 0 && !gameEndedRef.current) {
            gameEndedRef.current = true;
            // Defer the state updates to next tick to avoid setState during render
            setTimeout(() => {
                handleGameEnd();
            }, 0);
        }
    }, [timeLeft, gameState]);

    const generateWords = useCallback(() => {
        const shuffled = [...WORD_LIST].sort(() => Math.random() - 0.5);
        // Generate more words than needed
        const generatedWords: string[] = [];
        for (let i = 0; i < 100; i++) {
            generatedWords.push(shuffled[i % shuffled.length]);
        }
        return generatedWords;
    }, []);

    const startGame = () => {
        // Clear any existing timers
        if (timerRef.current) clearInterval(timerRef.current);
        if (countdownRef.current) clearInterval(countdownRef.current);
        gameEndedRef.current = false;

        setGameState('countdown');
        setCountdown(3);
        setWords(generateWords());
        setCurrentWordIndex(0);
        setInputValue('');
        setCorrectWords(0);
        setIncorrectWords(0);
        setTimeLeft(TEST_DURATION);

        // Countdown
        countdownRef.current = setInterval(() => {
            setCountdown(prev => {
                if (prev <= 1) {
                    if (countdownRef.current) clearInterval(countdownRef.current);
                    // Defer startTyping to avoid setState during render
                    setTimeout(() => startTyping(), 0);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const startTyping = () => {
        setGameState('playing');
        setTimeout(() => inputRef.current?.focus(), 100);

        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    if (timerRef.current) clearInterval(timerRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleGameEnd = () => {
        if (timerRef.current) clearInterval(timerRef.current);

        // Calculate WPM: words / time in minutes
        const elapsedMinutes = TEST_DURATION / 60;
        const calculatedWpm = Math.round(correctWords / elapsedMinutes);
        const totalAttempts = correctWords + incorrectWords;
        const calculatedAccuracy = totalAttempts > 0
            ? Math.round((correctWords / totalAttempts) * 100)
            : 100;

        setWpm(calculatedWpm);
        setAccuracy(calculatedAccuracy);
        setGameState('result');

        // Save score asynchronously after state updates
        saveScore('typing', calculatedWpm).catch(error => {
            console.error('Failed to save score:', error);
        });
    };

    const handleInputChange = (text: string) => {
        setInputValue(text);

        // Check for space (word submitted)
        if (text.endsWith(' ')) {
            const typedWord = text.trim();
            const currentWord = words[currentWordIndex];

            if (typedWord === currentWord) {
                setCorrectWords(prev => prev + 1);
            } else {
                setIncorrectWords(prev => prev + 1);
            }

            setCurrentWordIndex(prev => prev + 1);
            setInputValue('');
        }
    };

    const getCurrentWordHighlight = () => {
        const currentWord = words[currentWordIndex] || '';
        const typed = inputValue;

        return currentWord.split('').map((char, i) => {
            let color = colors.textSecondary; // default gray
            if (i < typed.length) {
                color = typed[i] === char ? colors.success : colors.danger; // green or red
            }
            return { char, color };
        });
    };

    const renderContent = () => {
        switch (gameState) {
            case 'waiting':
                return (
                    <View style={styles.mainContent}>
                        <View style={styles.centerBox}>
                            <Type size={80} color={colors.primary} />
                            <Text style={[styles.mainTitle, { color: colors.text }]}>Typing Test</Text>
                            <Text style={[styles.description, { color: colors.textSecondary }]}>
                                Type as many words as you can in {TEST_DURATION} seconds.
                            </Text>
                            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={startGame}>
                                <Text style={styles.buttonText}>Start Test</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );

            case 'countdown':
                return (
                    <View style={styles.mainContent}>
                        <View style={styles.centerBox}>
                            <Text style={[styles.countdownText, { color: colors.text }]}>{countdown}</Text>
                            <Text style={[styles.countdownHint, { color: colors.textSecondary }]}>Get ready...</Text>
                        </View>
                    </View>
                );

            case 'playing':
                const highlight = getCurrentWordHighlight();
                return (
                    <View style={styles.mainContent}>
                        <View style={styles.timerContainer}>
                            <Clock size={20} color="#fbbf24" />
                            <Text style={styles.timerText}>{timeLeft}s</Text>
                        </View>

                        <View style={styles.statsRow}>
                            <View style={styles.statBox}>
                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Correct</Text>
                                <Text style={[styles.statNumber, { color: colors.success }]}>{correctWords}</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Wrong</Text>
                                <Text style={[styles.statNumber, { color: colors.danger }]}>{incorrectWords}</Text>
                            </View>
                        </View>

                        <View style={[styles.wordDisplayContainer, { backgroundColor: colors.card }]}>
                            <View style={styles.wordsPreview}>
                                {words.slice(currentWordIndex, currentWordIndex + 5).map((word, i) => (
                                    <Text
                                        key={i}
                                        style={[
                                            styles.previewWord,
                                            { color: i === 0 ? colors.text : colors.textSecondary + '80' },
                                            i === 0 && styles.currentWord
                                        ]}
                                    >
                                        {i === 0 ? (
                                            highlight.map((h, j) => (
                                                <Text key={j} style={{ color: h.color }}>{h.char}</Text>
                                            ))
                                        ) : word}
                                        {' '}
                                    </Text>
                                ))}
                            </View>
                        </View>

                        <TextInput
                            ref={inputRef}
                            testID="typing-input"
                            style={[styles.textInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                            value={inputValue}
                            onChangeText={handleInputChange}
                            autoCapitalize="none"
                            autoCorrect={false}
                            placeholder="Type here..."
                            placeholderTextColor={colors.textSecondary}
                        />
                    </View>
                );

            case 'result':
                return (
                    <View style={styles.mainContent}>
                        <View style={styles.centerBox}>
                            <Trophy size={80} color="#fbbf24" />
                            <Text style={[styles.resultWpm, { color: colors.text }]}>{wpm} WPM</Text>
                            <Text style={[styles.resultAccuracy, { color: colors.textSecondary }]}>{accuracy}% Accuracy</Text>

                            <View style={styles.resultStats}>
                                <View style={styles.resultStatItem}>
                                    <Text style={[styles.resultStatLabel, { color: colors.textSecondary }]}>Correct</Text>
                                    <Text style={[styles.resultStatValue, { color: colors.success }]}>{correctWords}</Text>
                                </View>
                                <View style={styles.resultStatItem}>
                                    <Text style={[styles.resultStatLabel, { color: colors.textSecondary }]}>Wrong</Text>
                                    <Text style={[styles.resultStatValue, { color: colors.danger }]}>{incorrectWords}</Text>
                                </View>
                            </View>

                            {highScore && wpm >= highScore && (
                                <View style={styles.newRecordBadge}>
                                    <Trophy size={16} color="#fbbf24" />
                                    <Text style={styles.newRecordText}>New Personal Best!</Text>
                                </View>
                            )}

                            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={startGame}>
                                <RotateCcw size={20} color="#fff" style={{ marginRight: 8 }} />
                                <Text style={styles.buttonText}>Try Again</Text>
                            </TouchableOpacity>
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
                            <Text style={styles.statValue}>Best: {highScore} WPM</Text>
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
        paddingHorizontal: 20,
    },
    centerBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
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
    primaryButton: {
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 16,
        marginTop: 24,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#8b5cf6',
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
    countdownText: {
        fontSize: 120,
        fontWeight: 'bold',
    },
    countdownHint: {
        fontSize: 24,
        marginTop: 16,
    },
    timerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
    },
    timerText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fbbf24',
        marginLeft: 8,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
        marginBottom: 24,
    },
    statBox: {
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    statNumber: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    wordDisplayContainer: {
        borderRadius: 16,
        padding: 24,
        marginBottom: 24,
        minHeight: 100,
        justifyContent: 'center',
    },
    wordsPreview: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    previewWord: {
        fontSize: 24,
        fontFamily: 'monospace',
    },
    currentWord: {
        fontWeight: 'bold',
    },
    textInput: {
        borderRadius: 16,
        padding: 20,
        fontSize: 20,
        textAlign: 'center',
        borderWidth: 2,
    },
    resultWpm: {
        fontSize: 64,
        fontWeight: 'bold',
        marginTop: 16,
    },
    resultAccuracy: {
        fontSize: 24,
        marginTop: 8,
    },
    resultStats: {
        flexDirection: 'row',
        gap: 40,
        marginTop: 24,
    },
    resultStatItem: {
        alignItems: 'center',
    },
    resultStatLabel: {
        fontSize: 14,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    resultStatValue: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    newRecordBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(251, 191, 36, 0.2)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
        marginTop: 16,
        borderWidth: 1,
        borderColor: '#fbbf24',
    },
    newRecordText: {
        color: '#fbbf24',
        fontWeight: 'bold',
        marginLeft: 8,
    },
});
