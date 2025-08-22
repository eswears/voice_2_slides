/**
 * Jest Test Setup Configuration
 * Global test environment setup for Agent-2 components
 */

// Global test timeout for async operations
jest.setTimeout(30000);

// Environment variables for testing
process.env.NODE_ENV = 'test';
process.env.OPENAI_API_KEY = 'test-api-key';
process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
process.env.LOG_LEVEL = 'error'; // Reduce log noise in tests

// Global mocks for external dependencies
global.mockFFmpegCommand = jest.fn();
global.mockOpenAIResponse = {
  text: 'This is a test transcription with high confidence.',
  confidence: 0.97
};

// Mock console methods to reduce test noise
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Global test utilities
global.testUtils = {
  // Create mock audio file buffer
  createMockAudioBuffer: (sizeKB = 1024) => {
    return Buffer.alloc(sizeKB * 1024, 'mock audio data');
  },
  
  // Create mock audio file info
  createMockAudioInfo: (overrides = {}) => ({
    duration: 120.5,
    sampleRate: 44100,
    channels: 2,
    codec: 'mp3',
    bitRate: 128000,
    size: 5 * 1024 * 1024,
    format: 'mp3',
    ...overrides
  }),
  
  // Create mock transcription result
  createMockTranscription: (overrides = {}) => ({
    text: 'This is a sample transcription about artificial intelligence and machine learning.',
    confidence: 0.97,
    duration: 120,
    wordCount: 12,
    ...overrides
  }),
  
  // Create mock OpenAI response
  createMockOpenAIResponse: (text = 'Sample transcription', confidence = 0.97) => ({
    text,
    confidence,
    created: Date.now(),
    model: 'whisper-1'
  }),
  
  // Create mock performance data
  createMockPerformanceData: (overrides = {}) => ({
    processingTime: 45,
    confidence: 0.97,
    audioInfo: {
      duration: 120,
      size: 5 * 1024 * 1024
    },
    startTime: Date.now() - 45000,
    endTime: Date.now(),
    ...overrides
  }),
  
  // Wait for async operations
  waitFor: (ms = 100) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Mock file system operations
  mockFS: {
    existsSync: jest.fn(() => true),
    statSync: jest.fn(() => ({ size: 5 * 1024 * 1024 })),
    unlinkSync: jest.fn(),
    createReadStream: jest.fn(() => ({
      pipe: jest.fn(),
      on: jest.fn()
    }))
  }
};

// Global test data
global.testData = {
  // Sample audio file paths
  audioFiles: {
    mp3: '/test/sample.mp3',
    wav: '/test/sample.wav',
    m4a: '/test/sample.m4a',
    processed: '/test/processed.wav'
  },
  
  // Sample transcriptions
  transcriptions: {
    short: 'Hello world.',
    medium: 'This is a medium length transcription about technology and innovation.',
    long: 'This is a longer transcription that discusses artificial intelligence, machine learning, software development, and the future of technology in great detail.',
    technical: 'API endpoints, microservices, containerization, and cloud deployment strategies are crucial for modern software architecture.'
  },
  
  // Sample API responses
  apiResponses: {
    upload: {
      success: true,
      fileId: 'test-file-123',
      fileName: 'test.mp3',
      fileSize: 5242880
    },
    transcription: {
      success: true,
      fileId: 'test-file-123',
      transcription: 'Sample transcription text',
      confidence: 0.97
    },
    error: {
      success: false,
      error: 'TEST_ERROR',
      message: 'Test error message',
      retryable: true
    }
  },
  
  // Performance test data
  performance: {
    excellent: { processingTime: 25, confidence: 0.99 },
    good: { processingTime: 50, confidence: 0.97 },
    acceptable: { processingTime: 120, confidence: 0.95 },
    poor: { processingTime: 200, confidence: 0.88 }
  }
};

// Clean up after each test
afterEach(() => {
  // Clear all mocks
  jest.clearAllMocks();
  
  // Reset console mocks
  global.console.log.mockClear();
  global.console.debug.mockClear();
  global.console.info.mockClear();
  global.console.warn.mockClear();
  global.console.error.mockClear();
});

// Global error handling for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Mock external modules that aren't available in test environment
jest.mock('fs', () => global.testUtils.mockFS);

// Mock child_process for FFmpeg operations
jest.mock('child_process', () => ({
  exec: jest.fn((command, callback) => {
    if (command.includes('ffmpeg')) {
      setTimeout(() => callback(null, 'FFmpeg success', ''), 100);
    } else if (command.includes('ffprobe')) {
      const mockOutput = JSON.stringify({
        format: { duration: '120.5', bit_rate: '128000' },
        streams: [{ codec_type: 'audio', sample_rate: '44100', channels: 2, codec_name: 'mp3' }]
      });
      setTimeout(() => callback(null, mockOutput, ''), 100);
    } else {
      setTimeout(() => callback(null, 'Command executed', ''), 100);
    }
  }),
  spawn: jest.fn()
}));

// Mock multer for file upload testing
jest.mock('multer', () => {
  const multer = jest.fn(() => ({
    single: jest.fn(() => (req, res, next) => {
      req.file = {
        filename: 'test.mp3',
        path: '/test/uploads/test.mp3',
        size: 5242880,
        mimetype: 'audio/mpeg'
      };
      next();
    }),
    array: jest.fn(() => (req, res, next) => next())
  }));
  
  multer.memoryStorage = jest.fn();
  multer.diskStorage = jest.fn();
  return multer;
});

// Console log for test setup completion
console.log('✅ Jest test environment setup completed for Agent-2 components');