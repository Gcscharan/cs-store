module.exports = {
 preset: 'ts-jest', testEnvironment: 'node',
 testMatch: ['**/src/postgres/__tests__/*.postgres.integration.test.ts'],
 transform: {
  '^.+\\.ts$': ['ts-jest', { tsconfig: {
   types: ['jest', 'node'],
   typeRoots: ['../node_modules/@types', './node_modules/@types', './src/@types', './src/types'],
   skipLibCheck: true,
   noEmit: true,
  } }],
 },
 moduleFileExtensions: ['ts', 'js', 'json'],
 testTimeout: 60000, maxWorkers: 1,
 setupFiles: ['<rootDir>/tests/postgres-safety-guard.js'],
 watchman: false,
};
