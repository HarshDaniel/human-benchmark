import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { useScores } from '../../context/ScoreContext';
import { useTheme } from '../../context/ThemeContext';
import { LogOut, Zap, Brain, Eye, Type, Trophy, Clock } from 'lucide-react-native';
import PerformanceGraph from '../../components/PerformanceGraph';

export default function WelcomeScreen() {
    const { user, signOut } = useAuth();
    const router = useRouter();
    const { scores, getHighScoresForUser } = useScores();
    const { colors } = useTheme();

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
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <View>
                    <Text style={[styles.welcomeText, { color: colors.textSecondary }]}>Welcome back,</Text>
                    <Text style={[styles.usernameText, { color: colors.text }]}>{user || 'Guest'}</Text>
                </View>
                <TouchableOpacity style={[styles.signOutButton, { backgroundColor: colors.card }]} onPress={async () => await signOut()}>
                    <LogOut size={20} color={colors.textSecondary} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Get Started</Text>
                <View style={styles.grid}>
                    {benchmarkItems.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                            onPress={() => item.route && router.push(item.route as any)}
                        >
                            <View style={[styles.iconContainer, { backgroundColor: `${item.color}20` }]}>
                                {item.icon}
                            </View>
                            <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
                            <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>{item.description}</Text>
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
                        <Text style={[styles.sectionTitle, { color: colors.text }]}>Performance Summary</Text>
                        <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
                            <Text style={[styles.viewAllText, { color: colors.primary }]}>Full History</Text>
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
                                    <View key={item.id} style={[styles.detailedSummaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                                        <View style={styles.summaryHeader}>
                                            <View style={[styles.miniIcon, { backgroundColor: `${item.color}20` }]}>
                                                {React.cloneElement(item.icon as React.ReactElement, { size: 16 } as any)}
                                            </View>
                                            <Text style={[styles.summaryGameTitle, { color: colors.text }]}>{item.title}</Text>
                                        </View>
                                        <View style={[styles.summaryStatsRow, { backgroundColor: colors.background }]}>
                                            <View style={styles.statColumn}>
                                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Attempts</Text>
                                                <Text style={[styles.statValueText, { color: colors.text }]}>{count}</Text>
                                            </View>
                                            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                                            <View style={styles.statColumn}>
                                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Recent</Text>
                                                <Text style={[styles.statValueText, { color: colors.text }]}>{recent}{item.unit}</Text>
                                            </View>
                                            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                                            <View style={styles.statColumn}>
                                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Best</Text>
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
                        <View style={[styles.emptySummaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                            <Text style={[styles.emptySummaryText, { color: colors.textSecondary }]}>No stats available yet. Take a test to see your progress!</Text>
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}


const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_GAP = 16;
const HORIZONTAL_PADDING = 40; // 20px on each side
const CARD_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING - CARD_GAP) / 2;

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
    },
    usernameText: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    signOutButton: {
        padding: 10,
        borderRadius: 12,
    },
    content: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 16,
        marginTop: 10,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: CARD_GAP,
    },
    card: {
        width: CARD_WIDTH,
        height: CARD_WIDTH,
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        justifyContent: 'space-between',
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
        marginBottom: 6,
    },
    cardDescription: {
        fontSize: 12,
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
        fontSize: 14,
        fontWeight: '600',
    },
    detailedSummaryCard: {
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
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
        fontSize: 16,
        fontWeight: 'bold',
    },
    summaryStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 12,
    },
    statColumn: {
        flex: 1,
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 10,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    statValueText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    statDivider: {
        width: 1,
        height: 20,
    },
    bestContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    emptySummaryCard: {
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
    },
    emptySummaryText: {
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 20,
    },
});
