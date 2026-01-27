require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-reanimated', () => {
    const Reanimated = require('react-native-reanimated/mock');
    Reanimated.default.call = () => { };
    return Reanimated;
});

// Silence the warning: Animated: `useNativeDriver` is not supported because the native animated module is missing
jest.mock('react-native/src/private/animated/NativeAnimatedHelper');

// Mock react-native-svg
jest.mock('react-native-svg', () => {
    const React = require('react');
    const Component = (props) => React.createElement('View', props);
    return {
        __esModule: true,
        default: Component,
        Svg: Component,
        Circle: Component,
        Ellipse: Component,
        G: Component,
        Text: Component,
        TSpan: Component,
        TextPath: Component,
        Path: Component,
        Polygon: Component,
        Polyline: Component,
        Line: Component,
        Rect: Component,
        Use: Component,
        Image: Component,
        Symbol: Component,
        Defs: Component,
        LinearGradient: Component,
        RadialGradient: Component,
        Stop: Component,
        ClipPath: Component,
        Pattern: Component,
        Mask: Component,
    };
});

// Mock Expo constants
jest.mock('expo-constants', () => ({
    expoConfig: {
        extra: {},
    },
}));

// Mock expo-splash-screen
jest.mock('expo-splash-screen', () => ({
    preventAutoHideAsync: jest.fn(),
    hideAsync: jest.fn(),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
