import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, LayoutAnimation, Platform, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { useScores } from '../../context/ScoreContext';
import { useTheme } from '../../context/ThemeContext';
import { LogOut, Zap, Brain, Eye, Type, Hash, Trophy, Clock } from 'lucide-react-native';
import PerformanceGraph from '../../components/PerformanceGraph';

export default function WelcomeScreen() {
    const { user, signOut } = useAuth();
    const router = useRouter();
    const { scores, getHighScoresForUser } = useScores();
    const { colors } = useTheme();

    // Enable LayoutAnimation on Android
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }

    const [collapsedStates, setCollapsedStates] = React.useState<Record<string, boolean>>({});

    const toggleCollapse = (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setCollapsedStates(prev => ({
            ...prev,
            [id]: !prev[id]
        }));
    };

    const expandAll = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        const newStates: Record<string, boolean> = {};
        benchmarkItems.forEach(item => {
            newStates[item.id] = false;
        });
        setCollapsedStates(newStates);
    };

    const collapseAll = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        const newStates: Record<string, boolean> = {};
        benchmarkItems.forEach(item => {
            newStates[item.id] = true;
        });
        setCollapsedStates(newStates);
    };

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
        {
            id: 'chimp',
            title: 'Chimp Test',
            icon: <Hash size={24} color="#ec4899" />,
            color: '#ec4899',
            description: 'Are you smarter than a chimpanzee?',
            route: '/chimp-test',
            highScore: getHighScoresForUser('chimp'),
            unit: ' levels'
        },
    ];

    return (
        <SafeAreaView style={{ backgroundColor: colors.background }} className="flex-1">
            <View className="flex-row justify-between items-center px-5 pt-5 pb-2.5">
                <View>
                    <Text style={{ color: colors.textSecondary }} className="text-base">Welcome back,</Text>
                    <Text style={{ color: colors.text }} className="text-2xl font-bold">{user || 'Guest'}</Text>
                </View>
                <TouchableOpacity
                    style={{ backgroundColor: colors.card }}
                    className="p-2.5 rounded-xl"
                    onPress={async () => await signOut()}
                >
                    <LogOut size={20} color={colors.textSecondary} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
                <Text style={{ color: colors.text }} className="text-xl font-bold mb-4 mt-2.5">Get Started</Text>
                <View className="flex-row flex-wrap justify-between">
                    {benchmarkItems.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={{ backgroundColor: colors.card, borderColor: colors.border }}
                            className="w-[48%] rounded-2xl p-4 mb-4 border"
                            onPress={() => item.route && router.push(item.route as any)}
                        >
                            <View style={{ backgroundColor: `${item.color}20` }} className="w-12 h-12 rounded-xl justify-center items-center mb-3">
                                {item.icon}
                            </View>
                            <Text style={{ color: colors.text }} className="text-base font-bold mb-1.5">{item.title}</Text>
                            <Text style={{ color: colors.textSecondary }} className="text-xs leading-[18px]">{item.description}</Text>
                            {item.highScore !== undefined && (
                                <View className="flex-row items-center mt-2 bg-yellow-500/10 px-2 py-1 rounded-lg self-start">
                                    <Trophy size={12} color="#fbbf24" />
                                    <Text className="text-yellow-500 text-xs font-bold ml-1">{item.highScore}{item.unit}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    ))}
                </View>

                <View className="mt-2.5">
                    <View className="mb-4 mt-2.5">
                        <View className="flex-row justify-between items-center mb-2">
                            <Text style={{ color: colors.text }} className="text-xl font-bold">Performance Summary</Text>
                            <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
                                <Text style={{ color: colors.primary }} className="text-sm font-semibold">Full History</Text>
                            </TouchableOpacity>
                        </View>
                        <View className="flex-row justify-end items-center gap-2">
                            <TouchableOpacity onPress={expandAll}>
                                <Text style={{ color: colors.primary }} className="text-xs font-semibold">Expand All</Text>
                            </TouchableOpacity>
                            <Text style={{ color: colors.textSecondary }} className="text-xs">|</Text>
                            <TouchableOpacity onPress={collapseAll}>
                                <Text style={{ color: colors.primary }} className="text-xs font-semibold">Collapse All</Text>
                            </TouchableOpacity>
                        </View>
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
                                    <View key={item.id} style={{ backgroundColor: colors.card, borderColor: colors.border }} className="rounded-2xl p-4 mb-4 border">
                                        <View className="flex-row items-center mb-4">
                                            <View style={{ backgroundColor: `${item.color}20` }} className="w-8 h-8 rounded-lg justify-center items-center mr-3">
                                                {React.cloneElement(item.icon as React.ReactElement, { size: 16 } as any)}
                                            </View>
                                            <Text style={{ color: colors.text }} className="text-base font-bold">{item.title}</Text>
                                        </View>
                                        <View style={{ backgroundColor: colors.background }} className="flex-row items-center justify-between p-3 rounded-xl">
                                            <View className="flex-1 items-center">
                                                <Text style={{ color: colors.textSecondary }} className="text-[10px] uppercase tracking-widest mb-1">Attempts</Text>
                                                <Text style={{ color: colors.text }} className="text-sm font-bold">{count}</Text>
                                            </View>
                                            <View style={{ backgroundColor: colors.border }} className="w-[1px] h-5" />
                                            <View className="flex-1 items-center">
                                                <Text style={{ color: colors.textSecondary }} className="text-[10px] uppercase tracking-widest mb-1">Recent</Text>
                                                <Text style={{ color: colors.text }} className="text-sm font-bold">{recent}{item.unit}</Text>
                                            </View>
                                            <View style={{ backgroundColor: colors.border }} className="w-[1px] h-5" />
                                            <View className="flex-1 items-center">
                                                <Text style={{ color: colors.textSecondary }} className="text-[10px] uppercase tracking-widest mb-1">Best</Text>
                                                <View className="flex-row items-center">
                                                    <Trophy size={12} color="#fbbf24" style={{ marginRight: 4 }} />
                                                    <Text className="text-yellow-500 text-sm font-bold">{best}{item.unit}</Text>
                                                </View>
                                            </View>
                                        </View>
                                        <PerformanceGraph
                                            gameId={item.id}
                                            color={item.color}
                                            unit={item.unit}
                                            isCollapsed={!!collapsedStates[item.id]}
                                            onToggle={() => toggleCollapse(item.id)}
                                        />
                                    </View>
                                );
                            })
                    ) : (
                        <View style={{ backgroundColor: colors.card, borderColor: colors.border }} className="rounded-2xl p-6 items-center border-dashed border">
                            <Text style={{ color: colors.textSecondary }} className="text-center text-sm leading-5">No stats available yet. Take a test to see your progress!</Text>
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
