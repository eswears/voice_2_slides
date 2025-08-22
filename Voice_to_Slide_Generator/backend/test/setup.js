/**
 * Jest test setup configuration
 * Sets up environment variables and global test utilities
 */

require('dotenv').config();

// Global test utilities
global.testTimeout = 30000; // 30 seconds

// Mock console methods to reduce test noise
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

// Allow console in tests but suppress some noise
console.log = (...args) => {
  if (process.env.NODE_ENV === 'test' && !process.env.VERBOSE_TESTS) {
    // Only show important messages in tests
    if (args.some(arg => typeof arg === 'string' && 
        (arg.includes('✅') || arg.includes('❌') || arg.includes('Test')))) {
      originalConsoleLog(...args);
    }
  } else {
    originalConsoleLog(...args);
  }
};

// Restore console methods after tests
afterAll(async () => {
  console.log = originalConsoleLog;
  console.error = originalConsoleError;
  
  // Clean up any remaining async operations
  await new Promise(resolve => setTimeout(resolve, 100));
});

// Test environment validation
beforeAll(() => {
  if (!process.env.OPENAI_API_KEY) {
    console.warn('⚠️  OPENAI_API_KEY not set - some tests may fail');
  }
  
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('⚠️  ANTHROPIC_API_KEY not set - some tests may fail');
  }
});

// Global test helpers
global.testHelpers = {
  createMockFile: () => ({
    originalname: 'test-audio.mp3',
    filename: 'test-file-123.mp3',
    path: '/tmp/test-file-123.mp3',
    size: 1024000, // 1MB
    mimetype: 'audio/mpeg'
  }),
  
  createMockTranscription: () => ({
    success: true,
    transcription: 'This is a test transcription of audio content.',
    confidence: 0.97,
    duration: 120,
    wordCount: 8,
    processingTime: 15.5
  }),
  
  createMockPresentation: () => ({
    title: 'Test Presentation',
    slides: [
      {
        slideNumber: 1,
        title: 'Introduction',
        content: ['Welcome to the presentation', 'Overview of topics'],
        speakerNotes: 'This is the introduction slide with welcome message.'
      },
      {
        slideNumber: 2,
        title: 'Main Content',
        content: ['Key point 1', 'Key point 2', 'Supporting details'],
        speakerNotes: 'Main content section covering the primary topics.'
      }
    ],
    totalSlides: 2,
    generatedAt: new Date().toISOString()
  })
};