module.exports = {
 preset: 'ts-jest', testEnvironment: 'node',
 testMatch: ['**/src/postgres/__tests__/*.postgres.integration.test.ts'],
 testTimeout: 60000, maxWorkers: 1,
};
