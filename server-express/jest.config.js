module.exports = {
    testEnvironment: 'node',
    coverageDirectory: 'coverage',
    collectCoverageFrom: [
        '**/*.js',
        '!node_modules/**',
        '!coverage/**',
        '!jest.config.js',
        '!__tests__/**'
    ],
    testMatch: [
        '**/__tests__/**/*.test.js'
    ],
    testPathIgnorePatterns: [
        '/node_modules/',
        '/__tests__/setup.js'
    ],
    testTimeout: 10000,
    verbose: true
};
