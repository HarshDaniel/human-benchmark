import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export interface CustomAlertButton {
    text: string;
    onPress?: () => void;
    style?: 'default' | 'cancel' | 'destructive';
}

interface CustomAlertProps {
    visible: boolean;
    title: string;
    message: string;
    buttons?: CustomAlertButton[];
    onClose: () => void;
}

export default function CustomAlert({ visible, title, message, buttons = [], onClose }: CustomAlertProps) {
    const { colors, isDark } = useTheme();

    if (!visible) return null;

    // Default 'OK' button if no buttons provided
    const displayButtons = buttons.length > 0 ? buttons : [{ text: 'OK', onPress: onClose, style: 'default' }];

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={[styles.alertContainer, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
                            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                            <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>

                            <View style={styles.buttonContainer}>
                                {displayButtons.map((button, index) => (
                                    <TouchableOpacity
                                        key={index}
                                        style={[
                                            styles.button,
                                            button.style === 'destructive' && { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                                            // Add separator logic or margin if needed
                                            index > 0 && { marginLeft: 10 }
                                        ]}
                                        onPress={() => {
                                            if (button.onPress) {
                                                button.onPress();
                                            }
                                            // Close alert after action unless explicitly kept open (could add logic for that)
                                            onClose();
                                        }}
                                    >
                                        <Text style={[
                                            styles.buttonText,
                                            { color: colors.primary },
                                            button.style === 'cancel' && { color: colors.textSecondary, fontWeight: 'normal' },
                                            button.style === 'destructive' && { color: colors.danger, fontWeight: 'bold' },
                                            button.style === 'default' && { fontWeight: 'bold' }
                                        ]}>
                                            {button.text}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    alertContainer: {
        width: '100%',
        maxWidth: 320,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    message: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'center', // Center buttons
        flexWrap: 'wrap',
        width: '100%',
        gap: 12, // Gap between buttons
    },
    button: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 12,
        minWidth: 80,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        fontSize: 16,
    }
});
