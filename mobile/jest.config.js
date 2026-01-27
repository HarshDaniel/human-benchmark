module.exports = {
    preset: 'jest-expo',
    setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
    transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|lucide-react-native|expo-router|expo-linking|expo-constants|expo-modules-core|react-native-reanimated|react-native-gesture-handler|react-native-worklets-core|react-native-worklets)',
    ],
    testPathIgnorePatterns: [
        '/node_modules/',
        '/server/',
        '/admin-dashboard/',
        '<rootDir>/server-express/__tests__/setup.js'
    ],
};
