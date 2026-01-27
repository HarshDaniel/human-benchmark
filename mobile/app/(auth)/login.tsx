import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { LogIn, User, Lock } from 'lucide-react-native';

export default function LoginScreen() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { signIn } = useAuth();
    const router = useRouter();
    const { colors } = useTheme();

    const handleLogin = async () => {
        setError('');
        if (username && password) {
            try {
                await signIn(username, password);
            } catch (error: any) {
                setError(error.message || 'Login failed. Check your credentials.');
            }
        } else {
            setError('Please enter both username and password');
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ backgroundColor: colors.background }}
            className="flex-1"
        >
            <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}>
                <View className="items-center mb-10">
                    <View style={{ backgroundColor: colors.primary }} className="w-20 h-20 rounded-2xl justify-center items-center mb-5">
                        <LogIn size={40} color="#fff" />
                    </View>
                    <Text style={{ color: colors.text }} className="text-3xl font-bold mb-2">Welcome Back</Text>
                    <Text style={{ color: colors.textSecondary }} className="text-base">Sign in to continue your benchmark</Text>
                </View>

                <View style={{ backgroundColor: colors.card }} className="rounded-2xl p-6 shadow-lg elevation-8">
                    <View style={{ backgroundColor: colors.inputBackground, borderColor: colors.border }} className="flex-row items-center rounded-xl mb-4 px-3 border">
                        <User size={20} color={colors.textSecondary} style={{ marginRight: 12 }} />
                        <TextInput
                            style={{ color: colors.text }}
                            className="flex-1 h-[50px] text-base"
                            placeholder="Username"
                            placeholderTextColor={colors.textSecondary}
                            value={username}
                            onChangeText={setUsername}
                            autoCapitalize="none"
                        />
                    </View>

                    <View style={{ backgroundColor: colors.inputBackground, borderColor: colors.border }} className="flex-row items-center rounded-xl mb-4 px-3 border">
                        <Lock size={20} color={colors.textSecondary} style={{ marginRight: 12 }} />
                        <TextInput
                            style={{ color: colors.text }}
                            className="flex-1 h-[50px] text-base"
                            placeholder="Password"
                            placeholderTextColor={colors.textSecondary}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />
                    </View>

                    {error ? (
                        <View style={{ backgroundColor: colors.danger + '26', borderColor: colors.danger }} className="border rounded-lg p-3 mb-4">
                            <Text style={{ color: colors.danger }} className="text-sm text-center">{error}</Text>
                        </View>
                    ) : null}

                    <TouchableOpacity
                        style={{ backgroundColor: colors.primary, shadowColor: colors.primary }}
                        className="h-[54px] rounded-xl justify-center items-center mt-2 shadow-lg elevation-4"
                        onPress={handleLogin}
                    >
                        <Text className="text-white text-lg font-bold">Sign In</Text>
                    </TouchableOpacity>

                    <View className="flex-row justify-center mt-5">
                        <Text style={{ color: colors.textSecondary }} className="text-sm">Don't have an account? </Text>
                        <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                            <Text style={{ color: colors.primary }} className="text-sm font-bold">Sign Up</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
