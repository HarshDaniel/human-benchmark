import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScores } from '../../context/ScoreContext';
import { useTheme } from '../../context/ThemeContext';
import { Zap, Brain, Eye, MousePointer2, Type, Hash, TrendingUp, Calendar } from 'lucide-react-native';

export default function HistoryScreen() {
    const { scores } = useScores();
    const { colors, isDark } = useTheme();

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <SafeAreaView style={{ backgroundColor: colors.background }} className="flex-1">
            <View className="px-5 pt-5 pb-5">
                <Text style={{ color: colors.text }} className="text-3xl font-bold">History</Text>
                <Text style={{ color: colors.textSecondary }} className="text-base mt-1">Your recent benchmark performances</Text>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 0 }}>
                {scores.length > 0 ? (
                    scores.map((score) => {
                        const gameInfoMap = {
                            reaction: { title: 'Reaction Time', icon: <Zap size={20} color="#f59e0b" />, unit: ' ms', bgColor: 'rgba(245, 158, 11, 0.1)' },
                            memory: { title: 'Memory Test', icon: <Brain size={20} color="#3b82f6" />, unit: ' levels', bgColor: 'rgba(59, 130, 246, 0.1)' },
                            visual: { title: 'Visual Memory', icon: <Eye size={20} color="#10b981" />, unit: ' levels', bgColor: 'rgba(16, 185, 129, 0.1)' },
                            aim: { title: 'Aim Trainer', icon: <MousePointer2 size={20} color="#ef4444" />, unit: ' ms', bgColor: 'rgba(239, 68, 68, 0.1)' },
                            typing: { title: 'Typing Test', icon: <Type size={20} color="#8b5cf6" />, unit: ' WPM', bgColor: 'rgba(139, 92, 246, 0.1)' },
                            chimp: { title: 'Chimp Test', icon: <Hash size={20} color="#ec4899" />, unit: ' levels', bgColor: 'rgba(236, 72, 153, 0.1)' },
                        };
                        const gameInfo = gameInfoMap[score.gameId as keyof typeof gameInfoMap] || { title: 'Unknown', icon: <Zap size={20} color="#f59e0b" />, unit: '', bgColor: 'rgba(245, 158, 11, 0.1)' };

                        return (
                            <View key={score.id} style={{ backgroundColor: colors.card, borderColor: colors.border }} className="flex-row items-center rounded-2xl p-4 mb-4 border">
                                <View style={{ backgroundColor: gameInfo.bgColor }} className="w-12 h-12 rounded-xl justify-center items-center mr-4">
                                    {gameInfo.icon}
                                </View>
                                <View className="flex-1 flex-row justify-between items-center">
                                    <View className="flex-1">
                                        <Text style={{ color: colors.text }} className="text-lg font-bold mb-1">{gameInfo.title}</Text>
                                        <View className="flex-row items-center">
                                            <Calendar size={12} color={colors.textSecondary} style={{ marginRight: 4 }} />
                                            <Text style={{ color: colors.textSecondary }} className="text-xs">{formatDate(score.timestamp)}</Text>
                                        </View>
                                    </View>
                                    <View style={{ backgroundColor: colors.background }} className="flex-row items-baseline px-3 py-1.5 rounded-xl">
                                        <Text style={{ color: colors.text }} className="text-xl font-bold">{score.score}</Text>
                                        <Text style={{ color: colors.textSecondary }} className="text-xs ml-0.5 font-semibold">{gameInfo.unit}</Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })
                ) : (
                    <View className="flex-1 items-center justify-center mt-24">
                        <TrendingUp size={64} color={colors.textSecondary} />
                        <Text style={{ color: colors.text }} className="text-xl font-bold mt-5">No history yet.</Text>
                        <Text style={{ color: colors.textSecondary }} className="text-sm text-center mt-2 max-w-[250px]">Complete some benchmarks to track your progress!</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
