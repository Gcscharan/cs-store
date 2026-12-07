module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src/domains/identity/__tests__'],
  testMatch: ['**/accountDeletionService.mock.test.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: {
        isolatedModules: true,
        noImplicitAny: false,
        strictNullChecks: false,
        skipLibCheck: true,
        noEmit: true,
      },
    }],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  clearMocks: true,
  restoreMocks: true,
  watchman: false,
};
