import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useScores } from '../../context/ScoreContext';
import { useTheme } from '../../context/ThemeContext';
import { useAlert } from '../../context/AlertContext';
import { User, Mail, Calendar, Trophy, Edit2, Save, X, LogOut, Lock, ChevronDown, ChevronUp, Trash2, Moon, Sun, Smartphone } from 'lucide-react-native';
import { API_URL } from '../../constants/Config';

export default function ProfileScreen() {
    const { user, signOut, getAuthHeaders } = useAuth();
    const { scores, highScores } = useScores();
    const { themeMode, setThemeMode, colors, isDark } = useTheme();
    const { showAlert } = useAlert();
    const [email, setEmail] = useState('');
    const [createdAt, setCreatedAt] = useState<number | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editedEmail, setEditedEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPasswordChange, setShowPasswordChange] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');

    useEffect(() => {
        loadUserProfile();
    }, [user]);

    const loadUserProfile = async () => {
        if (!user) return;
        console.log('Loading profile for user:', user);
        console.log('API URL:', `${API_URL}/user/${user}`);
        try {
            const headers = await getAuthHeaders();
            const response = await fetch(`${API_URL}/user/${user}`, {
                headers
            });
            console.log('Profile response status:', response.status);

            if (response.ok) {
                const data = await response.json();
                console.log('Profile data received:', data);
                setEmail(data.email || '');
                setEditedEmail(data.email || '');
                setCreatedAt(data.created_at);
            } else {
                const errorData = await response.json();
                console.error('Profile fetch failed:', errorData);
                showAlert('Error', `Failed to load profile: ${errorData.error || 'Unknown error'}`);
            }
        } catch (error: any) {
            console.error('Failed to load profile:', error);
            showAlert('Error', `Cannot connect to server: ${error.message}`);
        }
    };

    const handleSaveEmail = async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const headers = await getAuthHeaders();
            const response = await fetch(`${API_URL}/user/${user}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify({ email: editedEmail }),
            });

            if (response.ok) {
                setEmail(editedEmail);
                setIsEditing(false);
                showAlert('Success', 'Email updated successfully');
            } else {
                showAlert('Error', 'Failed to update email');
            }
        } catch (error) {
            showAlert('Error', 'Cannot connect to server');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancelEdit = () => {
        setEditedEmail(email);
        setIsEditing(false);
    };

    const handleChangePassword = async () => {
        if (!user) return;

        if (!currentPassword || !newPassword || !confirmNewPassword) {
            showAlert('Error', 'Please fill in all fields');
            return;
        }

        if (newPassword !== confirmNewPassword) {
            showAlert('Error', 'New passwords do not match');
            return;
        }

        setIsLoading(true);
        try {
            const headers = await getAuthHeaders();
            const response = await fetch(`${API_URL}/user/${user}/password`, {
                method: 'PUT',
                headers,
                body: JSON.stringify({ currentPassword, newPassword }),
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Success', 'Password updated successfully');
                setShowPasswordChange(false);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmNewPassword('');
            } else {
                showAlert('Error', data.error || 'Failed to update password');
            }
        } catch (error) {
            showAlert('Error', 'Cannot connect to server');
        } finally {
            setIsLoading(false);
        }
    };

    const formatDate = (timestamp: number | null) => {
        if (!timestamp) return 'Unknown';
        const date = new Date(timestamp * 1000);
        return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    };

    const handleDeleteAccount = async () => {
        if (!user) return;

        if (!deletePassword) {
            showAlert('Error', 'Please enter your password to confirm deletion');
            return;
        }

        showAlert(
            'Delete Account',
            'Are you absolutely sure? This action cannot be undone. All your data will be permanently deleted.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        setIsLoading(true);
                        try {
                            const headers = await getAuthHeaders();
                            const response = await fetch(`${API_URL}/user/${user}`, {
                                method: 'DELETE',
                                headers,
                                body: JSON.stringify({ password: deletePassword }),
                            });

                            const data = await response.json();

                            if (response.ok) {
                                showAlert('Account Deleted', 'Your account has been permanently deleted.', [
                                    { text: 'OK', onPress: async () => await signOut() }
                                ]);
                            } else {
                                showAlert('Error', data.error || 'Failed to delete account');
                            }
                        } catch (error) {
                            showAlert('Error', 'Cannot connect to server');
                        } finally {
                            setIsLoading(false);
                            setDeletePassword('');
                            setShowDeleteConfirm(false);
                        }
                    }
                }
            ]
        );
    };

    const totalTests = scores.length;
    const highScoreCount = Object.keys(highScores).length;

    return (
        <SafeAreaView style={{ backgroundColor: colors.background }} className="flex-1">
            <ScrollView contentContainerStyle={{ padding: 20 }}>
                <Text style={{ color: colors.text }} className="text-3xl font-bold mb-6">Profile</Text>

                {/* Profile Card */}
                <View style={{ backgroundColor: colors.card, borderColor: colors.border }} className="rounded-2xl p-5 mb-4 border">
                    <View className="items-center mb-6">
                        <View style={{ backgroundColor: colors.iconBackground, borderColor: colors.primary }} className="w-20 h-20 rounded-full justify-center items-center border-2">
                            <User size={40} color={colors.primary} />
                        </View>
                    </View>

                    <View>
                        <View className="flex-row items-center py-3">
                            <User size={18} color={colors.textSecondary} />
                            <View className="flex-1 ml-3">
                                <Text style={{ color: colors.textSecondary }} className="text-xs uppercase tracking-widest mb-1">Username</Text>
                                <Text style={{ color: colors.text }} className="text-base font-semibold">{user || 'Guest'}</Text>
                            </View>
                        </View>

                        <View style={{ backgroundColor: colors.border }} className="h-[1px]" />

                        <View className="flex-row items-center py-3">
                            <Mail size={18} color={colors.textSecondary} />
                            <View className="flex-1 ml-3">
                                <Text style={{ color: colors.textSecondary }} className="text-xs uppercase tracking-widest mb-1">Email</Text>
                                {isEditing ? (
                                    <TextInput
                                        style={{ backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.primary }}
                                        className="text-base font-semibold p-2 rounded-lg border"
                                        value={editedEmail}
                                        onChangeText={setEditedEmail}
                                        placeholder="Enter your email"
                                        placeholderTextColor={colors.textSecondary}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                    />
                                ) : (
                                    <Text style={{ color: colors.text }} className="text-base font-semibold">{email || 'Not set'}</Text>
                                )}
                            </View>
                            {!isEditing ? (
                                <TouchableOpacity onPress={() => setIsEditing(true)} style={{ backgroundColor: colors.iconBackground }} className="p-2 rounded-lg">
                                    <Edit2 size={18} color={colors.primary} />
                                </TouchableOpacity>
                            ) : (
                                <View className="flex-row gap-2">
                                    <TouchableOpacity onPress={handleSaveEmail} style={{ backgroundColor: colors.iconBackground }} className="p-2 rounded-lg" disabled={isLoading}>
                                        <Save size={18} color={colors.success} />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={handleCancelEdit} style={{ backgroundColor: colors.iconBackground }} className="p-2 rounded-lg">
                                        <X size={18} color={colors.danger} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>

                        <View style={{ backgroundColor: colors.border }} className="h-[1px]" />

                        <View className="flex-row items-center py-3">
                            <Calendar size={18} color={colors.textSecondary} />
                            <View className="flex-1 ml-3">
                                <Text style={{ color: colors.textSecondary }} className="text-xs uppercase tracking-widest mb-1">Member Since</Text>
                                <Text style={{ color: colors.text }} className="text-base font-semibold">{formatDate(createdAt)}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Appearance Card */}
                <View style={{ backgroundColor: colors.card, borderColor: colors.border }} className="rounded-2xl p-5 mb-4 border">
                    <View className="flex-row items-center mb-4">
                        <Smartphone size={20} color={colors.primary} />
                        <Text style={{ color: colors.text }} className="text-lg font-bold ml-2">Appearance</Text>
                    </View>

                    <View className="flex-row justify-between gap-2">
                        <TouchableOpacity
                            style={themeMode === 'light' ? { backgroundColor: colors.primary + '20', borderColor: colors.primary } : {}}
                            className="flex-1 items-center justify-center p-3 rounded-xl border border-transparent"
                            onPress={() => setThemeMode('light')}
                        >
                            <Sun size={24} color={themeMode === 'light' ? colors.primary : colors.textSecondary} />
                            <Text style={{ color: themeMode === 'light' ? colors.primary : colors.textSecondary }} className="text-sm font-semibold mt-2">Light</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={themeMode === 'dark' ? { backgroundColor: colors.primary + '20', borderColor: colors.primary } : {}}
                            className="flex-1 items-center justify-center p-3 rounded-xl border border-transparent"
                            onPress={() => setThemeMode('dark')}
                        >
                            <Moon size={24} color={themeMode === 'dark' ? colors.primary : colors.textSecondary} />
                            <Text style={{ color: themeMode === 'dark' ? colors.primary : colors.textSecondary }} className="text-sm font-semibold mt-2">Dark</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={themeMode === 'system' ? { backgroundColor: colors.primary + '20', borderColor: colors.primary } : {}}
                            className="flex-1 items-center justify-center p-3 rounded-xl border border-transparent"
                            onPress={() => setThemeMode('system')}
                        >
                            <Smartphone size={24} color={themeMode === 'system' ? colors.primary : colors.textSecondary} />
                            <Text style={{ color: themeMode === 'system' ? colors.primary : colors.textSecondary }} className="text-sm font-semibold mt-2">System</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Password Change Card */}
                <View style={{ backgroundColor: colors.card, borderColor: colors.border }} className="rounded-2xl p-5 mb-4 border">
                    <TouchableOpacity
                        className="flex-row items-center mb-4"
                        onPress={() => setShowPasswordChange(!showPasswordChange)}
                        activeOpacity={0.7}
                    >
                        <View className="flex-row items-center flex-1">
                            <Lock size={20} color={colors.primary} />
                            <Text style={{ color: colors.text }} className="text-lg font-bold ml-2">Change Password</Text>
                        </View>
                        {showPasswordChange ? (
                            <ChevronUp size={18} color={colors.textSecondary} />
                        ) : (
                            <ChevronDown size={18} color={colors.textSecondary} />
                        )}
                    </TouchableOpacity>

                    {showPasswordChange && (
                        <View className="pt-2">
                            <TextInput
                                style={{ backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }}
                                className="rounded-xl p-3 text-base mb-3 border"
                                placeholder="Current Password"
                                placeholderTextColor={colors.textSecondary}
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                secureTextEntry
                            />
                            <TextInput
                                style={{ backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }}
                                className="rounded-xl p-3 text-base mb-3 border"
                                placeholder="New Password"
                                placeholderTextColor={colors.textSecondary}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                secureTextEntry
                            />
                            <TextInput
                                style={{ backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }}
                                className="rounded-xl p-3 text-base mb-3 border"
                                placeholder="Confirm New Password"
                                placeholderTextColor={colors.textSecondary}
                                value={confirmNewPassword}
                                onChangeText={setConfirmNewPassword}
                                secureTextEntry
                            />
                            <TouchableOpacity
                                style={{ backgroundColor: colors.primary }}
                                className="py-3.5 rounded-xl items-center mt-1"
                                onPress={handleChangePassword}
                                disabled={isLoading}
                            >
                                <Text className="text-white text-base font-semibold">{isLoading ? 'Updating...' : 'Update Password'}</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Stats Card */}
                <View style={{ backgroundColor: colors.card, borderColor: colors.border }} className="rounded-2xl p-5 mb-4 border">
                    <View className="flex-row items-center mb-4">
                        <Trophy size={20} color={colors.warning} />
                        <Text style={{ color: colors.text }} className="text-lg font-bold ml-2">Statistics</Text>
                    </View>

                    <View className="flex-row gap-3">
                        <View style={{ backgroundColor: colors.background }} className="flex-1 p-4 rounded-xl items-center">
                            <Text style={{ color: colors.primary }} className="text-3xl font-bold mb-1">{totalTests}</Text>
                            <Text style={{ color: colors.textSecondary }} className="text-xs text-center">Tests Completed</Text>
                        </View>
                        <View style={{ backgroundColor: colors.background }} className="flex-1 p-4 rounded-xl items-center">
                            <Text style={{ color: colors.primary }} className="text-3xl font-bold mb-1">{highScoreCount}</Text>
                            <Text style={{ color: colors.textSecondary }} className="text-xs text-center">Games Played</Text>
                        </View>
                    </View>
                </View>

                {/* Sign Out Button */}
                <TouchableOpacity
                    className="flex-row items-center justify-center py-4 px-6 rounded-2xl mt-2 border bg-red-500/10 border-red-500/30"
                    onPress={async () => await signOut()}
                >
                    <LogOut size={20} color={colors.danger} />
                    <Text style={{ color: colors.danger }} className="text-base font-semibold ml-2">Sign Out</Text>
                </TouchableOpacity>

                {/* Delete Account Section */}
                <View style={{ backgroundColor: colors.card }} className="rounded-2xl p-5 mt-4 border border-red-500/30">
                    <TouchableOpacity
                        className="flex-row items-center mb-4"
                        onPress={() => setShowDeleteConfirm(!showDeleteConfirm)}
                        activeOpacity={0.7}
                    >
                        <View className="flex-row items-center flex-1">
                            <Trash2 size={20} color={colors.danger} />
                            <Text style={{ color: colors.danger }} className="text-lg font-bold ml-2">Delete Account</Text>
                        </View>
                        {showDeleteConfirm ? (
                            <ChevronUp size={18} color={colors.danger} />
                        ) : (
                            <ChevronDown size={18} color={colors.danger} />
                        )}
                    </TouchableOpacity>

                    {showDeleteConfirm && (
                        <View className="pt-2">
                            <Text style={{ color: colors.textSecondary }} className="text-sm leading-5 mb-4">
                                This will permanently delete your account and all your scores. This action cannot be undone.
                            </Text>
                            <TextInput
                                style={{ backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }}
                                className="rounded-xl p-3 text-base mb-3 border"
                                placeholder="Enter your password to confirm"
                                placeholderTextColor={colors.textSecondary}
                                value={deletePassword}
                                onChangeText={setDeletePassword}
                                secureTextEntry
                            />
                            <TouchableOpacity
                                style={{ backgroundColor: colors.danger }}
                                className="flex-row items-center justify-center py-3.5 rounded-xl mt-1"
                                onPress={handleDeleteAccount}
                                disabled={isLoading}
                            >
                                <Trash2 size={18} color="#fff" />
                                <Text className="text-white text-base font-semibold ml-2">
                                    {isLoading ? 'Deleting...' : 'Delete My Account'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
