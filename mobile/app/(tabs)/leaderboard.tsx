import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Medal, Award, Zap, Brain, Eye, Keyboard, Hash } from 'lucide-react-native';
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
    { id: 'chimp', name: 'Chimp', icon: Hash, color: '#ec4899', unit: 'level', lowerIsBetter: false },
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
                    <View style={{ backgroundColor: colors.card }} className="w-7 h-7 rounded-full justify-center items-center">
                        <Text style={{ color: colors.textSecondary }} className="text-sm font-bold">{rank}</Text>
                    </View>
                );
        }
    };

    const renderItem = ({ item }: { item: LeaderboardEntry }) => {
        const isCurrentUser = item.username === user;

        return (
            <View style={[
                { backgroundColor: colors.card },
                isCurrentUser && {
                    backgroundColor: colors.primary + '15',
                    borderColor: colors.primary,
                    borderWidth: 1
                }
            ]} className="flex-row items-center rounded-xl p-4 mb-2">
                <View className="w-10 items-center">{getRankIcon(item.rank)}</View>
                <View className="flex-1 ml-3">
                    <Text style={[
                        { color: colors.text },
                        isCurrentUser && { color: colors.primary }
                    ]} className="text-base font-semibold">
                        {item.username}
                        {isCurrentUser && ' (You)'}
                    </Text>
                </View>
                <Text style={{ color: selectedGame.color }} className="text-base font-bold">{formatScore(item.score)}</Text>
            </View>
        );
    };

    return (
        <SafeAreaView style={{ backgroundColor: colors.background }} className="flex-1">
            <View className="flex-row items-center justify-center py-4 gap-3">
                <Trophy size={28} color="#fbbf24" />
                <Text style={{ color: colors.text }} className="text-3xl font-bold">Leaderboards</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }} className="mb-4" style={{ flexGrow: 0 }}>
                {GAMES.map((game) => (
                    <TouchableOpacity
                        key={game.id}
                        style={[
                            { backgroundColor: colors.card },
                            selectedGame.id === game.id && { backgroundColor: game.color + '30', borderColor: game.color },
                        ]}
                        className="flex-col items-center justify-center py-3 px-4 rounded-xl border border-transparent gap-1"
                        onPress={() => setSelectedGame(game)}
                    >
                        <game.icon
                            size={20}
                            color={selectedGame.id === game.id ? game.color : colors.textSecondary}
                        />
                        <Text
                            style={{ color: selectedGame.id === game.id ? game.color : colors.textSecondary }}
                            className="text-xs font-semibold"
                        >
                            {game.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <View className="flex-1 px-4">
                {isLoading ? (
                    <View className="flex-1 justify-center items-center gap-3">
                        <ActivityIndicator size="large" color={selectedGame.color} />
                        <Text style={{ color: colors.textSecondary }} className="text-base">Loading leaderboard...</Text>
                    </View>
                ) : error ? (
                    <View className="flex-1 justify-center items-center">
                        <Text style={{ color: colors.danger }} className="text-base">Failed to load leaderboard</Text>
                    </View>
                ) : leaderboard && leaderboard.length > 0 ? (
                    <FlatList
                        data={leaderboard}
                        renderItem={renderItem}
                        keyExtractor={(item) => `${item.rank}-${item.username}`}
                        contentContainerStyle={{ paddingBottom: 20 }}
                        showsVerticalScrollIndicator={false}
                    />
                ) : (
                    <View className="flex-1 justify-center items-center gap-3">
                        <selectedGame.icon size={48} color={colors.textSecondary} />
                        <Text style={{ color: colors.textSecondary }} className="text-lg font-semibold">No scores yet</Text>
                        <Text style={{ color: colors.textSecondary }} className="text-sm">Be the first to play!</Text>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}
