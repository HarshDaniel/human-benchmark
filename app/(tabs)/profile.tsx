import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useScores } from '../../context/ScoreContext';
import { useTheme } from '../../context/ThemeContext';
import { User, Mail, Calendar, Trophy, Edit2, Save, X, LogOut, Lock, ChevronDown, ChevronUp, Trash2, Moon, Sun, Monitor } from 'lucide-react-native';
import { API_URL } from '../../constants/Config';

export default function ProfileScreen() {
    const { user, signOut, getAuthHeaders } = useAuth();
    const { scores, highScores } = useScores();
    const { themeMode, setThemeMode, colors, isDark } = useTheme();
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
                Alert.alert('Error', `Failed to load profile: ${errorData.error || 'Unknown error'}`);
            }
        } catch (error: any) {
            console.error('Failed to load profile:', error);
            Alert.alert('Error', `Cannot connect to server: ${error.message}`);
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
                Alert.alert('Success', 'Email updated successfully');
            } else {
                Alert.alert('Error', 'Failed to update email');
            }
        } catch (error) {
            Alert.alert('Error', 'Cannot connect to server');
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
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }

        if (newPassword !== confirmNewPassword) {
            Alert.alert('Error', 'New passwords do not match');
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
                Alert.alert('Success', 'Password updated successfully');
                setShowPasswordChange(false);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmNewPassword('');
            } else {
                Alert.alert('Error', data.error || 'Failed to update password');
            }
        } catch (error) {
            Alert.alert('Error', 'Cannot connect to server');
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
            Alert.alert('Error', 'Please enter your password to confirm deletion');
            return;
        }

        Alert.alert(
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
                                Alert.alert('Account Deleted', 'Your account has been permanently deleted.');
                                await signOut();
                            } else {
                                Alert.alert('Error', data.error || 'Failed to delete account');
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Cannot connect to server');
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
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: colors.text }]}>Profile</Text>

                {/* Profile Card */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.avatarContainer}>
                        <View style={[styles.avatar, { backgroundColor: colors.iconBackground, borderColor: colors.primary }]}>
                            <User size={40} color={colors.primary} />
                        </View>
                    </View>

                    <View style={styles.infoSection}>
                        <View style={styles.infoRow}>
                            <User size={18} color={colors.textSecondary} />
                            <View style={styles.infoContent}>
                                <Text style={[styles.label, { color: colors.textSecondary }]}>Username</Text>
                                <Text style={[styles.value, { color: colors.text }]}>{user || 'Guest'}</Text>
                            </View>
                        </View>

                        <View style={[styles.divider, { backgroundColor: colors.border }]} />

                        <View style={styles.infoRow}>
                            <Mail size={18} color={colors.textSecondary} />
                            <View style={styles.infoContent}>
                                <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
                                {isEditing ? (
                                    <TextInput
                                        style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.primary }]}
                                        value={editedEmail}
                                        onChangeText={setEditedEmail}
                                        placeholder="Enter your email"
                                        placeholderTextColor={colors.textSecondary}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                    />
                                ) : (
                                    <Text style={[styles.value, { color: colors.text }]}>{email || 'Not set'}</Text>
                                )}
                            </View>
                            {!isEditing ? (
                                <TouchableOpacity onPress={() => setIsEditing(true)} style={[styles.iconButton, { backgroundColor: colors.iconBackground }]}>
                                    <Edit2 size={18} color={colors.primary} />
                                </TouchableOpacity>
                            ) : (
                                <View style={styles.editActions}>
                                    <TouchableOpacity onPress={handleSaveEmail} style={[styles.iconButton, { backgroundColor: colors.iconBackground }]} disabled={isLoading}>
                                        <Save size={18} color={colors.success} />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={handleCancelEdit} style={[styles.iconButton, { backgroundColor: colors.iconBackground }]}>
                                        <X size={18} color={colors.danger} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>

                        <View style={[styles.divider, { backgroundColor: colors.border }]} />

                        <View style={styles.infoRow}>
                            <Calendar size={18} color={colors.textSecondary} />
                            <View style={styles.infoContent}>
                                <Text style={[styles.label, { color: colors.textSecondary }]}>Member Since</Text>
                                <Text style={[styles.value, { color: colors.text }]}>{formatDate(createdAt)}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Appearance Card */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.cardHeader}>
                        <Monitor size={20} color={colors.primary} />
                        <Text style={[styles.cardTitle, { color: colors.text }]}>Appearance</Text>
                    </View>

                    <View style={styles.themeOptions}>
                        <TouchableOpacity
                            style={[
                                styles.themeOption,
                                themeMode === 'light' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                            ]}
                            onPress={() => setThemeMode('light')}
                        >
                            <Sun size={24} color={themeMode === 'light' ? colors.primary : colors.textSecondary} />
                            <Text style={[
                                styles.themeText,
                                { color: themeMode === 'light' ? colors.primary : colors.textSecondary }
                            ]}>Light</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.themeOption,
                                themeMode === 'dark' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                            ]}
                            onPress={() => setThemeMode('dark')}
                        >
                            <Moon size={24} color={themeMode === 'dark' ? colors.primary : colors.textSecondary} />
                            <Text style={[
                                styles.themeText,
                                { color: themeMode === 'dark' ? colors.primary : colors.textSecondary }
                            ]}>Dark</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.themeOption,
                                themeMode === 'system' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                            ]}
                            onPress={() => setThemeMode('system')}
                        >
                            <Monitor size={24} color={themeMode === 'system' ? colors.primary : colors.textSecondary} />
                            <Text style={[
                                styles.themeText,
                                { color: themeMode === 'system' ? colors.primary : colors.textSecondary }
                            ]}>System</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Password Change Card */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <TouchableOpacity
                        style={styles.cardHeader}
                        onPress={() => setShowPasswordChange(!showPasswordChange)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.cardHeaderLeft}>
                            <Lock size={20} color={colors.primary} />
                            <Text style={[styles.cardTitle, { color: colors.text }]}>Change Password</Text>
                        </View>
                        {showPasswordChange ? (
                            <ChevronUp size={18} color={colors.textSecondary} />
                        ) : (
                            <ChevronDown size={18} color={colors.textSecondary} />
                        )}
                    </TouchableOpacity>

                    {showPasswordChange && (
                        <View style={styles.passwordChangeSection}>
                            <TextInput
                                style={[styles.passwordInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
                                placeholder="Current Password"
                                placeholderTextColor={colors.textSecondary}
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                secureTextEntry
                            />
                            <TextInput
                                style={[styles.passwordInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
                                placeholder="New Password"
                                placeholderTextColor={colors.textSecondary}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                secureTextEntry
                            />
                            <TextInput
                                style={[styles.passwordInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
                                placeholder="Confirm New Password"
                                placeholderTextColor={colors.textSecondary}
                                value={confirmNewPassword}
                                onChangeText={setConfirmNewPassword}
                                secureTextEntry
                            />
                            <TouchableOpacity
                                style={[styles.updatePasswordButton, { backgroundColor: colors.primary }]}
                                onPress={handleChangePassword}
                                disabled={isLoading}
                            >
                                <Text style={styles.updatePasswordText}>{isLoading ? 'Updating...' : 'Update Password'}</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Stats Card */}
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.cardHeader}>
                        <Trophy size={20} color={colors.warning} />
                        <Text style={[styles.cardTitle, { color: colors.text }]}>Statistics</Text>
                    </View>

                    <View style={styles.statsGrid}>
                        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
                            <Text style={[styles.statValue, { color: colors.primary }]}>{totalTests}</Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Tests Completed</Text>
                        </View>
                        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
                            <Text style={[styles.statValue, { color: colors.primary }]}>{highScoreCount}</Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Games Played</Text>
                        </View>
                    </View>
                </View>

                {/* Sign Out Button */}
                <TouchableOpacity style={[styles.signOutButton, { borderColor: 'rgba(239, 68, 68, 0.3)', backgroundColor: 'rgba(239, 68, 68, 0.1)' }]} onPress={async () => await signOut()}>
                    <LogOut size={20} color={colors.danger} />
                    <Text style={[styles.signOutText, { color: colors.danger }]}>Sign Out</Text>
                </TouchableOpacity>

                {/* Delete Account Section */}
                <View style={[styles.card, styles.dangerCard, { backgroundColor: colors.card, borderColor: 'rgba(239, 68, 68, 0.3)' }]}>
                    <TouchableOpacity
                        style={styles.cardHeader}
                        onPress={() => setShowDeleteConfirm(!showDeleteConfirm)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.cardHeaderLeft}>
                            <Trash2 size={20} color={colors.danger} />
                            <Text style={[styles.dangerCardTitle, { color: colors.danger }]}>Delete Account</Text>
                        </View>
                        {showDeleteConfirm ? (
                            <ChevronUp size={18} color={colors.danger} />
                        ) : (
                            <ChevronDown size={18} color={colors.danger} />
                        )}
                    </TouchableOpacity>

                    {showDeleteConfirm && (
                        <View style={styles.deleteSection}>
                            <Text style={[styles.dangerText, { color: colors.textSecondary }]}>
                                This will permanently delete your account and all your scores. This action cannot be undone.
                            </Text>
                            <TextInput
                                style={[styles.passwordInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
                                placeholder="Enter your password to confirm"
                                placeholderTextColor={colors.textSecondary}
                                value={deletePassword}
                                onChangeText={setDeletePassword}
                                secureTextEntry
                            />
                            <TouchableOpacity
                                style={[styles.deleteButton, { backgroundColor: colors.danger }]}
                                onPress={handleDeleteAccount}
                                disabled={isLoading}
                            >
                                <Trash2 size={18} color="#fff" />
                                <Text style={styles.deleteButtonText}>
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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f172a',
    },
    content: {
        padding: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 24,
    },
    card: {
        backgroundColor: '#1e293b',
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#334155',
    },
    avatarContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#3b82f6',
    },
    infoSection: {
        gap: 0,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    infoContent: {
        flex: 1,
        marginLeft: 12,
    },
    label: {
        fontSize: 12,
        color: '#64748b',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    value: {
        fontSize: 16,
        color: '#fff',
        fontWeight: '600',
    },
    input: {
        fontSize: 16,
        color: '#fff',
        fontWeight: '600',
        backgroundColor: '#0f172a',
        padding: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#3b82f6',
    },
    iconButton: {
        padding: 8,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    editActions: {
        flexDirection: 'row',
        gap: 8,
    },
    divider: {
        height: 1,
        backgroundColor: '#334155',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    cardHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    passwordChangeSection: {
        paddingTop: 8,
    },
    passwordInput: {
        backgroundColor: '#0f172a',
        borderRadius: 12,
        padding: 12,
        color: '#fff',
        fontSize: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#334155',
    },
    updatePasswordButton: {
        backgroundColor: '#3b82f6',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 4,
    },
    updatePasswordText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        marginLeft: 8,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    statBox: {
        flex: 1,
        backgroundColor: '#0f172a',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#3b82f6',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: '#64748b',
        textAlign: 'center',
    },
    signOutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 16,
        marginTop: 8,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    signOutText: {
        color: '#ef4444',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
    dangerCard: {
        borderColor: 'rgba(239, 68, 68, 0.3)',
        marginTop: 16,
    },
    dangerCardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#ef4444',
        marginLeft: 8,
    },
    dangerText: {
        color: '#94a3b8',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 16,
    },
    deleteSection: {
        paddingTop: 8,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ef4444',
        paddingVertical: 14,
        borderRadius: 12,
        marginTop: 4,
    },
    deleteButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
    themeOptions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    themeOption: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    themeText: {
        fontSize: 14,
        fontWeight: '600',
        marginTop: 8,
    },
});
