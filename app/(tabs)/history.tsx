import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScores } from '../../context/ScoreContext';
import { Zap, Brain, Eye, MousePointer2, Type, TrendingUp, Calendar } from 'lucide-react-native';

export default function HistoryScreen() {
    const { scores } = useScores();

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>History</Text>
                <Text style={styles.subtitle}>Your recent benchmark performances</Text>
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
                            <View key={score.id} style={styles.historyCard}>
                                <View style={[styles.iconBackground, { backgroundColor: gameInfo.bgColor }]}>
                                    {gameInfo.icon}
                                </View>
                                <View style={styles.historyMain}>
                                    <View style={styles.historyInfo}>
                                        <Text style={styles.gameTitle}>{gameInfo.title}</Text>
                                        <View style={styles.dateContainer}>
                                            <Calendar size={12} color="#64748b" style={{ marginRight: 4 }} />
                                            <Text style={styles.dateText}>{formatDate(score.timestamp)}</Text>
                                        </View>
                                    </View>
                                    <View style={styles.scoreContainer}>
                                        <Text style={styles.scoreValue}>{score.score}</Text>
                                        <Text style={styles.scoreUnit}>{gameInfo.unit}</Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })
                ) : (
                    <View style={styles.emptyContainer}>
                        <TrendingUp size={64} color="#334155" />
                        <Text style={styles.emptyText}>No history yet.</Text>
                        <Text style={styles.emptySubtext}>Complete some benchmarks to track your progress!</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f172a',
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
    },
    subtitle: {
        fontSize: 16,
        color: '#94a3b8',
        marginTop: 4,
    },
    content: {
        padding: 20,
        paddingTop: 0,
    },
    historyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1e293b',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#334155',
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
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        color: '#64748b',
        fontSize: 12,
    },
    scoreContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        backgroundColor: '#0f172a',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    scoreValue: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    scoreUnit: {
        color: '#94a3b8',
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
        color: '#fff',
        marginTop: 20,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#64748b',
        textAlign: 'center',
        marginTop: 8,
        maxWidth: 250,
    },
});
