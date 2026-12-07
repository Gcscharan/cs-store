const base = require('./jest.config');

module.exports = {
  ...base,
  setupFiles: ['<rootDir>/jest.integration.preflight.js', '<rootDir>/jest.networkGuard.js'],
  testPathIgnorePatterns: [],
  testMatch: [
    '<rootDir>/src/__tests__/realTimeSynchronization.integration.test.tsx',
    '<rootDir>/src/__tests__/mobileAssignWebSync.integration.test.tsx',
    '<rootDir>/src/tests/task8.2-mobile-pack-web-updates.test.ts',
    '<rootDir>/src/tests/fullLifecycle.test.tsx',
  ],
};
