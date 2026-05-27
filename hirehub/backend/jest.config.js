// jest.config.js
// Jest configuration for HireHub Nepal backend tests

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFilesAfterEnv: ['./tests/setup.js'],
  // Show individual test names in output
  verbose: true,
  // Stop after first test suite failure
  bail: false,
  // Timeout per test (10 seconds for DB operations)
  testTimeout: 10000,
  // Force exit after tests complete
  forceExit: true,
  // Run tests sequentially (important for DB tests)
  
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'controllers/**/*.js',
    'middleware/**/*.js',
    'models/**/*.js',
    '!**/node_modules/**',
  ],
};
