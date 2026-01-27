import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { UserPlus, User, Lock, Mail } from 'lucide-react-native';

export default function RegisterScreen() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const { signUp } = useAuth();
    const router = useRouter();
    const { colors } = useTheme();

    const handleRegister = async () => {
        setError('');

        if (!username || !email || !password || !confirmPassword) {
            setError('Please fill in all fields');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (username.length < 3) {
            setError('Username must be at least 3 characters long');
            return;
        }

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            setError('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one symbol.');
            return;
        }

        try {
            await signUp(username, email, password);
        } catch (error: any) {
            setError(error.message || 'Registration failed. Username might already be taken.');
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
                    <View style={{ backgroundColor: colors.success }} className="w-20 h-20 rounded-2xl justify-center items-center mb-5">
                        <UserPlus size={40} color="#fff" />
                    </View>
                    <Text style={{ color: colors.text }} className="text-3xl font-bold mb-2">Create Account</Text>
                    <Text style={{ color: colors.textSecondary }} className="text-base">Join the benchmark community</Text>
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
                        <Mail size={20} color={colors.textSecondary} style={{ marginRight: 12 }} />
                        <TextInput
                            style={{ color: colors.text }}
                            className="flex-1 h-[50px] text-base"
                            placeholder="Email"
                            placeholderTextColor={colors.textSecondary}
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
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

                    <View style={{ backgroundColor: colors.inputBackground, borderColor: colors.border }} className="flex-row items-center rounded-xl mb-4 px-3 border">
                        <Lock size={20} color={colors.textSecondary} style={{ marginRight: 12 }} />
                        <TextInput
                            style={{ color: colors.text }}
                            className="flex-1 h-[50px] text-base"
                            placeholder="Confirm Password"
                            placeholderTextColor={colors.textSecondary}
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry
                        />
                    </View>

                    {error ? (
                        <View style={{ backgroundColor: colors.danger + '26', borderColor: colors.danger }} className="border rounded-lg p-3 mb-4">
                            <Text style={{ color: colors.danger }} className="text-sm text-center">{error}</Text>
                        </View>
                    ) : null}

                    <TouchableOpacity
                        style={{ backgroundColor: colors.success, shadowColor: colors.success }}
                        className="h-[54px] rounded-xl justify-center items-center mt-2 shadow-lg elevation-4"
                        onPress={handleRegister}
                    >
                        <Text className="text-white text-lg font-bold">Sign Up</Text>
                    </TouchableOpacity>

                    <View className="flex-row justify-center mt-5">
                        <Text style={{ color: colors.textSecondary }} className="text-sm">Already have an account? </Text>
                        <TouchableOpacity onPress={() => router.back()}>
                            <Text style={{ color: colors.success }} className="text-sm font-bold">Sign In</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
