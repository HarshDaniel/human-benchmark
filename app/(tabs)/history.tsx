import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScores } from '../../context/ScoreContext';
import { useTheme } from '../../context/ThemeContext';
import { Zap, Brain, Eye, MousePointer2, Type, TrendingUp, Calendar } from 'lucide-react-native';

export default function HistoryScreen() {
    const { scores } = useScores();
    const { colors, isDark } = useTheme();

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>History</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your recent benchmark performances</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {scores.length > 0 ? (
                    scores.map((score) => {
                        const gameInfoMap = {
                            reaction: { title: 'Reaction Time', icon: <Zap size={20} color="#f59e0b" />, unit: ' ms', bgColor: 'rgba(245, 158, 11, 0.1)' },
                            memory: { title: 'Memory Test', icon: <Brain size={20} color="#3b82f6" />, unit: ' levels', bgColor: 'rgba(59, 130, 246, 0.1)' },
                            visual: { title: 'Visual Memory', icon: <Eye size={20} color="#10b981" />, unit: ' levels', bgColor: 'rgba(16, 185, 129, 0.1)' },
                            aim: { title: 'Aim Trainer', icon: <MousePointer2 size={20} color="#ef4444" />, unit: ' ms', bgColor: 'rgba(239, 68, 68, 0.1)' },
                            typing: { title: 'Typing Test', icon: <Type size={20} color="#8b5cf6" />, unit: ' WPM', bgColor: 'rgba(139, 92, 246, 0.1)' },
                        };
                        const gameInfo = gameInfoMap[score.gameId as keyof typeof gameInfoMap] || { title: 'Unknown', icon: <Zap size={20} color="#f59e0b" />, unit: '', bgColor: 'rgba(245, 158, 11, 0.1)' };

                        return (
                            <View key={score.id} style={[styles.historyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                <View style={[styles.iconBackground, { backgroundColor: gameInfo.bgColor }]}>
                                    {gameInfo.icon}
                                </View>
                                <View style={styles.historyMain}>
                                    <View style={styles.historyInfo}>
                                        <Text style={[styles.gameTitle, { color: colors.text }]}>{gameInfo.title}</Text>
                                        <View style={styles.dateContainer}>
                                            <Calendar size={12} color={colors.textSecondary} style={{ marginRight: 4 }} />
                                            <Text style={[styles.dateText, { color: colors.textSecondary }]}>{formatDate(score.timestamp)}</Text>
                                        </View>
                                    </View>
                                    <View style={[styles.scoreContainer, { backgroundColor: colors.background }]}>
                                        <Text style={[styles.scoreValue, { color: colors.text }]}>{score.score}</Text>
                                        <Text style={[styles.scoreUnit, { color: colors.textSecondary }]}>{gameInfo.unit}</Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })
                ) : (
                    <View style={styles.emptyContainer}>
                        <TrendingUp size={64} color={colors.textSecondary} />
                        <Text style={[styles.emptyText, { color: colors.text }]}>No history yet.</Text>
                        <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>Complete some benchmarks to track your progress!</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    subtitle: {
        fontSize: 16,
        marginTop: 4,
    },
    content: {
        padding: 20,
        paddingTop: 0,
    },
    historyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
    },
    iconBackground: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    historyMain: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    historyInfo: {
        flex: 1,
    },
    gameTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        fontSize: 12,
    },
    scoreContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    scoreValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    scoreUnit: {
        fontSize: 12,
        marginLeft: 2,
        fontWeight: '600',
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 100,
    },
    emptyText: {
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 20,
    },
    emptySubtext: {
        fontSize: 14,
        textAlign: 'center',
        marginTop: 8,
        maxWidth: 250,
    },
});
