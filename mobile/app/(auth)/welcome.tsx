import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { Zap, Brain, Eye, Keyboard, Hash, ArrowRight } from 'lucide-react-native';

const features = [
    { icon: Zap, label: 'Reaction Time', color: '#f59e0b' },
    { icon: Brain, label: 'Memory', color: '#8b5cf6' },
    { icon: Eye, label: 'Visual Memory', color: '#3b82f6' },
    { icon: Keyboard, label: 'Typing Speed', color: '#10b981' },
    { icon: Hash, label: 'Chimp Test', color: '#ec4899' },
];

export default function WelcomeScreen() {
    const router = useRouter();
    const { colors } = useTheme();

    return (
        <ScrollView
            style={{ backgroundColor: colors.background }}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}
        >
            {/* Branding */}
            <View className="items-center mb-8">
                <View
                    style={{ backgroundColor: colors.primary }}
                    className="w-24 h-24 rounded-3xl justify-center items-center mb-6"
                >
                    <Brain size={52} color="#fff" />
                </View>
                <Text style={{ color: colors.text }} className="text-4xl font-bold mb-2 text-center">
                    Human Benchmark
                </Text>
                <Text style={{ color: colors.textSecondary }} className="text-base text-center px-4">
                    Measure and improve your cognitive abilities
                </Text>
            </View>

            {/* Feature Highlights */}
            <View style={{ backgroundColor: colors.card }} className="rounded-2xl p-5 mb-8 shadow-lg elevation-8">
                <Text style={{ color: colors.textSecondary }} className="text-xs font-semibold uppercase tracking-wider mb-4 text-center">
                    Test Your Skills
                </Text>
                <View className="flex-row flex-wrap justify-center gap-4">
                    {features.map((feature) => (
                        <View key={feature.label} className="items-center w-[70px]">
                            <View
                                style={{ backgroundColor: feature.color + '1A' }}
                                className="w-14 h-14 rounded-2xl justify-center items-center mb-2"
                            >
                                <feature.icon size={28} color={feature.color} />
                            </View>
                            <Text
                                style={{ color: colors.textSecondary }}
                                className="text-xs text-center"
                                numberOfLines={2}
                            >
                                {feature.label}
                            </Text>
                        </View>
                    ))}
                </View>
            </View>

            {/* Action Buttons */}
            <View className="gap-3">
                <TouchableOpacity
                    style={{ backgroundColor: colors.success, shadowColor: colors.success }}
                    className="h-[54px] rounded-xl justify-center items-center flex-row shadow-lg elevation-4"
                    onPress={() => router.push('/(auth)/register')}
                >
                    <Text className="text-white text-lg font-bold mr-2">Get Started</Text>
                    <ArrowRight size={20} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity
                    style={{ borderColor: colors.primary }}
                    className="h-[54px] rounded-xl justify-center items-center flex-row border-2"
                    onPress={() => router.push('/(auth)/login')}
                >
                    <Text style={{ color: colors.primary }} className="text-lg font-bold">
                        Sign In
                    </Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}
