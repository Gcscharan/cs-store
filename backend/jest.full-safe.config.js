// Recycle test workers so the complete suite cannot accumulate every module
// and Mongo fixture in one V8 heap. Each suite still owns its isolated replset.
module.exports = {
  ...require('./jest.config'),
  moduleNameMapper: {
    ...(require('./jest.config').moduleNameMapper || {}),
    '^[.][.]/postgres/identityRepository$': '<rootDir>/tests/helpers/identityRepositoryAuthTestAdapter.ts',
  },
  maxWorkers: 2,
  workerIdleMemoryLimit: '512MB',
};
