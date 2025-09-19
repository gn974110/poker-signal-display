/**
 * Jest Configuration for Poker Signal Display Backend
 * Configured for comprehensive test coverage with >90% requirement
 */

module.exports = {
  // Test environment
  testEnvironment: 'node',

  // Test file patterns
  testMatch: [
    '**/__tests__/**/*.test.js',
    '**/?(*.)+(spec|test).js'
  ],

  // Setup files
  setupFilesAfterEnv: [
    '<rootDir>/__tests__/setup/jest.setup.js'
  ],

  // Coverage configuration
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/*.test.js',
    '!src/**/__tests__/**',
    '!**/node_modules/**',
    '!**/*.config.js'
  ],

  // Coverage thresholds - >90% requirement
  coverageThreshold: {
    global: {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    },
    // Per-directory thresholds
    './src/dao/': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    './src/models/': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    './src/services/': {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    },
    './src/routes/': {
      branches: 85,
      functions: 85,
      lines: 85,
      statements: 85
    }
  },

  // Coverage reporters
  coverageReporters: [
    'text',
    'text-summary',
    'html',
    'lcov',
    'json',
    'json-summary'
  ],

  // Coverage directory
  coverageDirectory: 'coverage',

  // Test timeout (increased for database operations)
  testTimeout: 30000,

  // Concurrent tests (reduced for database testing)
  maxConcurrency: 5,

  // Test result processor
  verbose: true,

  // Module paths
  moduleDirectories: [
    'node_modules',
    'src'
  ],

  // Module file extensions
  moduleFileExtensions: [
    'js',
    'json'
  ],

  // Clear mocks between tests
  clearMocks: true,
  restoreMocks: true,

  // Test result formatting
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: 'test-results',
      outputName: 'junit.xml',
      classNameTemplate: '{classname}',
      titleTemplate: '{title}',
      ancestorSeparator: ' › ',
      usePathForSuiteName: true
    }],
    ['jest-html-reporter', {
      pageTitle: 'Poker Signal Display - Test Report',
      outputPath: 'test-results/test-report.html',
      includeFailureMsg: true,
      includeSuiteFailure: true,
      theme: 'lightTheme'
    }]
  ],

  // Global variables
  globals: {
    'NODE_ENV': 'test'
  },

  // Transform ignore patterns
  transformIgnorePatterns: [
    '/node_modules/(?!(@babel|@jest))'
  ],

  // Test categories via patterns
  projects: [
    {
      displayName: 'unit',
      testMatch: [
        '<rootDir>/__tests__/dao/**/*.test.js',
        '<rootDir>/__tests__/models/**/*.test.js',
        '<rootDir>/__tests__/routes/**/*.test.js',
        '<rootDir>/__tests__/services/**/*.test.js',
        '<rootDir>/src/**/__tests__/**/*.test.js'
      ]
    },
    {
      displayName: 'integration',
      testMatch: [
        '<rootDir>/__tests__/integration/**/*.test.js'
      ],
      timeout: 60000
    },
    {
      displayName: 'performance',
      testMatch: [
        '<rootDir>/__tests__/performance/**/*.test.js'
      ],
      timeout: 120000
    }
  ],

  // Error handling
  errorOnDeprecated: true,

  // Performance optimizations
  cache: true,
  cacheDirectory: '<rootDir>/.jest-cache',

  // Notification settings
  notify: false,
  notifyMode: 'failure-change',

  // Watch settings (for development)
  watchPathIgnorePatterns: [
    '/node_modules/',
    '/coverage/',
    '/test-results/'
  ],

  // Custom test environment settings for database testing
  testEnvironmentOptions: {
    NODE_ENV: 'test'
  }
};