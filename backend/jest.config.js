module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: [
    "**/__tests__/**/*.ts",
    "**/?(*.)+(spec|test).ts"
  ],
  testPathIgnorePatterns: [
    "<rootDir>/dist/",
    "<rootDir>/coverage/",
    "<rootDir>/tests/stress/",
  ],
  transform: {
    "^.+\\.ts$": ["ts-jest", {
      tsconfig: {
        isolatedModules: true,
        noImplicitAny: false,
        strictNullChecks: false,
        strictFunctionTypes: false,
        noImplicitReturns: false,
        noFallthroughCasesInSwitch: false,
        skipLibCheck: true,
        noEmit: true
      }
    }],
  },
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/**/*.d.ts",
    "!src/index.ts",
    "!src/config/**",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov", "html"],
  setupFiles: ["<rootDir>/tests/setup.ts"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup-globals.ts"],
  testTimeout: 120000, // Increased from 60000 to 120000
  // Each suite provisions its own in-memory replica set; serialize to keep
  // resource use predictable while retaining transaction support.
  maxWorkers: 1,
  moduleFileExtensions: ["ts", "js", "json"],
  verbose: true,
  clearMocks: true,
  resetMocks: false,
  restoreMocks: true,
  testEnvironmentOptions: {
    NODE_ENV: "test",
  },
  watchman: false,
};
