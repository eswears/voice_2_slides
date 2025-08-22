/**
 * Jest Configuration for Voice-to-Slide Generator Backend
 * Enhanced for Agent-2 transcription service testing
 */

module.exports = {
  // Test environment
  testEnvironment: 'node',
  
  // Test file patterns
  testMatch: [
    '**/test/**/*.test.js',
    '**/__tests__/**/*.js', 
    '**/?(*.)+(spec|test).js'
  ],
  
  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/', 
    '/temp_uploads/', 
    '/temp_processed/',
    '/coverage/'
  ],
  
  // Coverage configuration (disabled for now)
  collectCoverage: false,
  
  // Test setup
  setupFilesAfterEnv: ['<rootDir>/test/setupTests.js'],
  
  // Test execution
  verbose: true,
  testTimeout: 30000, // 30 seconds for API calls
  clearMocks: true,
  restoreMocks: true,
  
  // Global test variables
  globals: {
    'TEST_ENV': 'jest',
    'WHISPER_API_TIMEOUT': 60000,
    'MOCK_AUDIO_PROCESSING': true
  },
  
  // Module name mapping
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@services/(.*)$': '<rootDir>/services/$1',
    '^@utils/(.*)$': '<rootDir>/utils/$1',
    '^@config/(.*)$': '<rootDir>/config/$1'
  },
  
  // Performance monitoring
  detectLeaks: false,
  maxWorkers: '50%'
};