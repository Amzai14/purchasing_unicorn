const path = require('path');

module.exports = {
  testEnvironment: 'node',
  setupFiles: [path.resolve(__dirname, './node_modules/dotenv/config')],
  setupFilesAfterEnv: [
    '<rootDir>/jest.setup.js'
  ],
  testMatch: [
    '<rootDir>/tests/**/*.test.js',
    '<rootDir>/tests/**/*.spec.js',
    '<rootDir>/test/**/*.test.js'
  ],
  collectCoverageFrom: [
    'utils/**/*.js',
    'app/api/**/*.js',
    '!**/node_modules/**',
    '!**/.next/**'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
