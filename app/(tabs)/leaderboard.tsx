import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Medal, Award, Zap, Brain, Eye, Keyboard } from 'lucide-react-native';
import { API_URL } from '../../constants/Config';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

interface LeaderboardEntry {
    rank: number;
    username: string;
    score: number;
}

const GAMES = [
    { id: 'reaction', name: 'Reaction', icon: Zap, color: '#f59e0b', unit: 'ms', lowerIsBetter: true },
    { id: 'memory', name: 'Memory', icon: Brain, color: '#3b82f6', unit: 'level', lowerIsBetter: false },
    { id: 'visual', name: 'Visual', icon: Eye, color: '#8b5cf6', unit: 'level', lowerIsBetter: false },
    { id: 'typing', name: 'Typing', icon: Keyboard, color: '#10b981', unit: 'WPM', lowerIsBetter: false },
];

export default function LeaderboardScreen() {
    const [selectedGame, setSelectedGame] = useState(GAMES[0]);
    const { user } = useAuth();
    const { colors, isDark } = useTheme();

    const { data: leaderboard, isLoading, error } = useQuery<LeaderboardEntry[]>({
        queryKey: ['leaderboard', selectedGame.id],
        queryFn: async () => {
            const response = await fetch(`${API_URL}/leaderboard/${selectedGame.id}`);
            if (!response.ok) throw new Error('Failed to fetch leaderboard');
            return response.json();
        },
        staleTime: 30000, // Cache for 30 seconds
    });

    const formatScore = (score: number) => {
        if (selectedGame.lowerIsBetter) {
            return `${score}${selectedGame.unit}`;
        }
        return `${score} ${selectedGame.unit}`;
    };

    const getRankIcon = (rank: number) => {
        switch (rank) {
            case 1:
                return <Trophy size={24} color="#fbbf24" />;
            case 2:
                return <Medal size={24} color="#9ca3af" />;
            case 3:
                return <Award size={24} color="#cd7f32" />;
            default:
                return (
                    <View style={[styles.rankNumber, { backgroundColor: colors.card }]}>
                        <Text style={[styles.rankNumberText, { color: colors.textSecondary }]}>{rank}</Text>
                    </View>
                );
        }
    };

    const renderItem = ({ item }: { item: LeaderboardEntry }) => {
        const isCurrentUser = item.username === user;

        return (
            <View style={[
                styles.leaderboardItem,
                { backgroundColor: colors.card },
                isCurrentUser && {
                    backgroundColor: colors.primary + '15',
                    borderColor: colors.primary,
                    borderWidth: 1
                }
            ]}>
                <View style={styles.rankContainer}>{getRankIcon(item.rank)}</View>
                <View style={styles.userInfo}>
                    <Text style={[
                        styles.username,
                        { color: colors.text },
                        isCurrentUser && { color: colors.primary }
                    ]}>
                        {item.username}
                        {isCurrentUser && ' (You)'}
                    </Text>
                </View>
                <Text style={[styles.score, { color: selectedGame.color }]}>{formatScore(item.score)}</Text>
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <Trophy size={28} color="#fbbf24" />
                <Text style={[styles.title, { color: colors.text }]}>Leaderboards</Text>
            </View>

            <View style={styles.gameSelector}>
                {GAMES.map((game) => (
                    <TouchableOpacity
                        key={game.id}
                        style={[
                            styles.gameTab,
                            { backgroundColor: colors.card },
                            selectedGame.id === game.id && { backgroundColor: game.color + '30', borderColor: game.color },
                        ]}
                        onPress={() => setSelectedGame(game)}
                    >
                        <game.icon
                            size={20}
                            color={selectedGame.id === game.id ? game.color : colors.textSecondary}
                        />
                        <Text
                            style={[
                                styles.gameTabText,
                                { color: colors.textSecondary },
                                selectedGame.id === game.id && { color: game.color },
                            ]}
                        >
                            {game.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            <View style={styles.content}>
                {isLoading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={selectedGame.color} />
                        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading leaderboard...</Text>
                    </View>
                ) : error ? (
                    <View style={styles.errorContainer}>
                        <Text style={[styles.errorText, { color: colors.danger }]}>Failed to load leaderboard</Text>
                    </View>
                ) : leaderboard && leaderboard.length > 0 ? (
                    <FlatList
                        data={leaderboard}
                        renderItem={renderItem}
                        keyExtractor={(item) => `${item.rank}-${item.username}`}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                    />
                ) : (
                    <View style={styles.emptyContainer}>
                        <selectedGame.icon size={48} color={colors.textSecondary} />
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No scores yet</Text>
                        <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>Be the first to play!</Text>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 12,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    gameSelector: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        gap: 8,
        marginBottom: 16,
    },
    gameTab: {
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'transparent',
        gap: 4,
    },
    gameTabText: {
        fontSize: 12,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 16,
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        fontSize: 16,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
    },
    emptySubtext: {
        fontSize: 14,
    },
    listContent: {
        paddingBottom: 20,
    },
    leaderboardItem: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
    },
    rankContainer: {
        width: 40,
        alignItems: 'center',
    },
    rankNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    rankNumberText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    userInfo: {
        flex: 1,
        marginLeft: 12,
    },
    username: {
        fontSize: 16,
        fontWeight: '600',
    },
    score: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
