const { defaults } = require('jest-config');

module.exports = {
  preset: 'jest-expo',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.timerReset.js', '<rootDir>/jest.setup.js'],
  setupFiles: ['<rootDir>/jest.networkGuard.js'],
  watchman: false,
  roots: ['<rootDir>/src'],
  testMatch: [
    '**/__tests__/**/*.test.ts?(x)',
    '**/?(*.)+(spec|test).ts?(x)',
  ],
  // These suites require an API/socket service or a physical Android device.
  // They remain available through jest.integration.config.js.
  testPathIgnorePatterns: [
    '<rootDir>/src/__tests__/androidPhysicalDeviceNetwork\\.(bugCondition|preservation)\\.test\\.ts$',
    '<rootDir>/src/__tests__/realTimeSynchronization\\.integration\\.test\\.tsx$',
    '<rootDir>/src/__tests__/mobileAssignWebSync\\.integration\\.test\\.tsx$',
    '<rootDir>/src/tests/task8\\.2-mobile-pack-web-updates\\.test\\.ts$',
    '<rootDir>/src/tests/fullLifecycle\\.test\\.tsx$',
  ],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        jsx: 'react-jsx',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        skipLibCheck: true,
      },
      diagnostics: false,
    }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|@react-native-firebase|expo|@expo|expo-modules-core|expo-location|expo-device|expo-font|expo-asset|@expo/vector-icons|@testing-library|socket.io-client)/)',
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/types/**',
    '!src/**/__tests__/**',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@react-navigation/native-stack$': '<rootDir>/__mocks__/nativeStackNavigator.js',
    '^react-native-maps$': '<rootDir>/__mocks__/reactNativeMaps.js',
    '^@expo/vector-icons$': '<rootDir>/__mocks__/expoVectorIcons.js',
    '\\.(jpg|jpeg|png|gif|eot|otf|webp|svg|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$': '<rootDir>/__mocks__/fileMock.js',
  },
  globals: {
    'ts-jest': {
      useESM: true,
    },
  },
};
