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
                    <View className="flex-1 px-5">
                        <View className="flex-1 justify-center items-center px-5">
                            <Type size={80} color={colors.primary} />
                            <Text style={{ color: colors.text }} className="text-3xl font-bold mt-6 text-center">
                                Typing Test
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-lg text-center mt-3 leading-7">
                                Type as many words as you can in {TEST_DURATION} seconds.
                            </Text>
                            <TouchableOpacity
                                style={{ backgroundColor: colors.primary }}
                                className="px-8 py-4 rounded-xl mt-6 flex-row items-center shadow-lg elevation-4"
                                onPress={startGame}
                            >
                                <Text className="text-white text-lg font-bold">Start Test</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );

            case 'countdown':
                return (
                    <View className="flex-1 px-5">
                        <View className="flex-1 justify-center items-center px-5">
                            <Text style={{ color: colors.text }} className="text-[120px] font-bold">
                                {countdown}
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-2xl mt-4">
                                Get ready...
                            </Text>
                        </View>
                    </View>
                );

            case 'playing':
                const highlight = getCurrentWordHighlight();
                return (
                    <View className="flex-1 px-5">
                        <View className="flex-row items-center justify-center py-4">
                            <Clock size={20} color="#fbbf24" />
                            <Text className="text-2xl font-bold text-yellow-500 ml-2">
                                {timeLeft}s
                            </Text>
                        </View>

                        <View className="flex-row justify-center gap-6 mb-6">
                            <View className="items-center">
                                <Text style={{ color: colors.textSecondary }} className="text-xs uppercase tracking-widest">
                                    Correct
                                </Text>
                                <Text style={{ color: colors.success }} className="text-3xl font-bold">
                                    {correctWords}
                                </Text>
                            </View>
                            <View className="items-center">
                                <Text style={{ color: colors.textSecondary }} className="text-xs uppercase tracking-widest">
                                    Wrong
                                </Text>
                                <Text style={{ color: colors.danger }} className="text-3xl font-bold">
                                    {incorrectWords}
                                </Text>
                            </View>
                        </View>

                        <View style={{ backgroundColor: colors.card }} className="rounded-2xl p-6 mb-6 min-h-[100px] justify-center">
                            <View className="flex-row flex-wrap justify-center">
                                {words.slice(currentWordIndex, currentWordIndex + 5).map((word, i) => (
                                    <Text
                                        key={i}
                                        style={[
                                            {
                                                fontSize: 24,
                                                fontFamily: 'monospace',
                                                fontWeight: i === 0 ? 'bold' : 'normal',
                                                color: i === 0 ? colors.text : colors.textSecondary + '80'
                                            }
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
                            style={{
                                backgroundColor: colors.card,
                                color: colors.text,
                                borderColor: colors.border
                            }}
                            className="rounded-2xl p-5 text-xl text-center border-2 border-solid"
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
                    <View className="flex-1 px-5">
                        <View className="flex-1 justify-center items-center px-5">
                            <Trophy size={80} color="#fbbf24" />
                            <Text style={{ color: colors.text }} className="text-[64px] font-bold mt-4">
                                {wpm} WPM
                            </Text>
                            <Text style={{ color: colors.textSecondary }} className="text-2xl mt-2">
                                {accuracy}% Accuracy
                            </Text>

                            <View className="flex-row gap-10 mt-6">
                                <View className="items-center">
                                    <Text style={{ color: colors.textSecondary }} className="text-sm uppercase tracking-widest">
                                        Correct
                                    </Text>
                                    <Text style={{ color: colors.success }} className="text-[32px] font-bold">
                                        {correctWords}
                                    </Text>
                                </View>
                                <View className="items-center">
                                    <Text style={{ color: colors.textSecondary }} className="text-sm uppercase tracking-widest">
                                        Wrong
                                    </Text>
                                    <Text style={{ color: colors.danger }} className="text-[32px] font-bold">
                                        {incorrectWords}
                                    </Text>
                                </View>
                            </View>

                            {highScore && wpm >= highScore && (
                                <View className="flex-row items-center bg-yellow-500/20 px-4 py-2 rounded-xl mt-4 border border-yellow-500">
                                    <Trophy size={16} color="#fbbf24" />
                                    <Text className="text-yellow-500 font-bold ml-2">New Personal Best!</Text>
                                </View>
                            )}

                            <TouchableOpacity
                                style={{ backgroundColor: colors.primary }}
                                className="px-8 py-4 rounded-xl mt-6 flex-row items-center shadow-lg elevation-4"
                                onPress={startGame}
                            >
                                <RotateCcw size={20} color="#fff" style={{ marginRight: 8 }} />
                                <Text className="text-white text-lg font-bold">Try Again</Text>
                            </TouchableOpacity>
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
                            <Text className="text-yellow-500 text-sm font-bold ml-1.5">Best: {highScore} WPM</Text>
                        </View>
                    )}
                </View>
            </View>

            {renderContent()}
        </SafeAreaView>
    );
}
