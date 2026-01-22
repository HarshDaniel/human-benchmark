import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { useScores } from '../../context/ScoreContext';
import { LogOut, Zap, Brain, Eye, Type, Trophy, Clock } from 'lucide-react-native';
import PerformanceGraph from '../../components/PerformanceGraph';

export default function WelcomeScreen() {
    const { user, signOut } = useAuth();
    const router = useRouter();
    const { scores, getHighScoresForUser } = useScores();

    const benchmarkItems = [
        {
            id: 'reaction',
            title: 'Reaction Time',
            icon: <Zap size={24} color="#f59e0b" />,
            color: '#f59e0b',
            description: 'Test your visual reflexes.',
            route: '/reaction-time',
            highScore: getHighScoresForUser('reaction'),
            unit: ' ms'
        },
        {
            id: 'memory',
            title: 'Memory Test',
            icon: <Brain size={24} color="#3b82f6" />,
            color: '#3b82f6',
            description: 'How many items can you remember?',
            route: '/memory-test',
            highScore: getHighScoresForUser('memory'),
            unit: ' levels'
        },
        {
            id: 'visual',
            title: 'Visual Memory',
            icon: <Eye size={24} color="#10b981" />,
            color: '#10b981',
            description: 'Remember the pattern of squares.',
            route: '/visual-memory',
            highScore: getHighScoresForUser('visual'),
            unit: ' levels'
        },
        {
            id: 'typing',
            title: 'Typing Test',
            icon: <Type size={24} color="#8b5cf6" />,
            color: '#8b5cf6',
            description: 'How fast can you type?',
            route: '/typing-test',
            highScore: getHighScoresForUser('typing'),
            unit: ' WPM'
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.welcomeText}>Welcome back,</Text>
                    <Text style={styles.usernameText}>{user || 'Guest'}</Text>
                </View>
                <TouchableOpacity style={styles.signOutButton} onPress={async () => await signOut()}>
                    <LogOut size={20} color="#94a3b8" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.sectionTitle}>Get Started</Text>
                <View style={styles.grid}>
                    {benchmarkItems.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={styles.card}
                            onPress={() => item.route && router.push(item.route as any)}
                        >
                            <View style={[styles.iconContainer, { backgroundColor: `${item.color}20` }]}>
                                {item.icon}
                            </View>
                            <Text style={styles.cardTitle}>{item.title}</Text>
                            <Text style={styles.cardDescription}>{item.description}</Text>
                            {item.highScore !== undefined && (
                                <View style={styles.cardScore}>
                                    <Trophy size={12} color="#fbbf24" />
                                    <Text style={styles.cardScoreText}>{item.highScore}{item.unit}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.statsContainer}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Performance Summary</Text>
                        <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
                            <Text style={styles.viewAllText}>Full History</Text>
                        </TouchableOpacity>
                    </View>

                    {benchmarkItems.some(item => scores.some(s => s.gameId === item.id)) ? (
                        benchmarkItems
                            .filter(item => scores.some(s => s.gameId === item.id))
                            .map(item => {
                                const gameScores = scores.filter(s => s.gameId === item.id);
                                const count = gameScores.length;
                                const recent = gameScores[0]?.score;
                                const best = getHighScoresForUser(item.id);

                                return (
                                    <View key={item.id} style={styles.detailedSummaryCard}>
                                        <View style={styles.summaryHeader}>
                                            <View style={[styles.miniIcon, { backgroundColor: `${item.color}20` }]}>
                                                {React.cloneElement(item.icon as React.ReactElement, { size: 16 } as any)}
                                            </View>
                                            <Text style={styles.summaryGameTitle}>{item.title}</Text>
                                        </View>
                                        <View style={styles.summaryStatsRow}>
                                            <View style={styles.statColumn}>
                                                <Text style={styles.statLabel}>Attempts</Text>
                                                <Text style={styles.statValueText}>{count}</Text>
                                            </View>
                                            <View style={styles.statDivider} />
                                            <View style={styles.statColumn}>
                                                <Text style={styles.statLabel}>Recent</Text>
                                                <Text style={styles.statValueText}>{recent}{item.unit}</Text>
                                            </View>
                                            <View style={styles.statDivider} />
                                            <View style={styles.statColumn}>
                                                <Text style={styles.statLabel}>Best</Text>
                                                <View style={styles.bestContainer}>
                                                    <Trophy size={12} color="#fbbf24" style={{ marginRight: 4 }} />
                                                    <Text style={[styles.statValueText, { color: '#fbbf24' }]}>{best}{item.unit}</Text>
                                                </View>
                                            </View>
                                        </View>
                                        <PerformanceGraph
                                            gameId={item.id}
                                            color={item.color}
                                            unit={item.unit}
                                        />
                                    </View>
                                );
                            })
                    ) : (
                        <View style={styles.emptySummaryCard}>
                            <Text style={styles.emptySummaryText}>No stats available yet. Take a test to see your progress!</Text>
                        </View>
                    )}
                </View>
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 10,
    },
    welcomeText: {
        fontSize: 16,
        color: '#94a3b8',
    },
    usernameText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
    },
    signOutButton: {
        padding: 10,
        borderRadius: 12,
        backgroundColor: '#1e293b',
    },
    content: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 16,
        marginTop: 10,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '48%',
        backgroundColor: '#1e293b',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#334155',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 6,
    },
    cardDescription: {
        fontSize: 12,
        color: '#94a3b8',
        lineHeight: 18,
    },
    cardScore: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    cardScoreText: {
        color: '#fbbf24',
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    statsContainer: {
        marginTop: 10,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        marginTop: 10,
    },
    viewAllText: {
        color: '#3b82f6',
        fontSize: 14,
        fontWeight: '600',
    },
    detailedSummaryCard: {
        backgroundColor: '#1e293b',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#334155',
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    miniIcon: {
        width: 32,
        height: 32,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    summaryGameTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    summaryStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#0f172a',
        padding: 12,
        borderRadius: 12,
    },
    statColumn: {
        flex: 1,
        alignItems: 'center',
    },
    statLabel: {
        color: '#64748b',
        fontSize: 10,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    statValueText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
    },
    statDivider: {
        width: 1,
        height: 20,
        backgroundColor: '#1e293b',
    },
    bestContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    emptySummaryCard: {
        backgroundColor: '#1e293b',
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: '#334155',
    },
    emptySummaryText: {
        color: '#64748b',
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 20,
    },
});
