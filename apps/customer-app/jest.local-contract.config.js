module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/local-integration/*.test.js'],
  setupFiles: ['<rootDir>/jest.integration.preflight.js', '<rootDir>/jest.networkGuard.js'],
  watchman: false,
  // First application-client import is compiled by ts-jest in this Node suite.
  testTimeout: 15000,
  transform: { '^.+\\.ts$': ['ts-jest', { diagnostics: false, tsconfig: { esModuleInterop: true, skipLibCheck: true } }] },
};
