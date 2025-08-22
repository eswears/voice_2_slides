/**
 * Test Helper Functions
 * Common utilities for Agent-2 component testing
 */

const path = require('path');
const fs = require('fs');

class TestHelpers {
  /**
   * Generate mock audio file for testing
   */
  static generateMockAudioFile(filename = 'test.mp3', sizeKB = 1024) {
    const buffer = Buffer.alloc(sizeKB * 1024, 'mock audio data');
    const filePath = path.join(__dirname, '..', 'fixtures', filename);
    
    // Ensure fixtures directory exists
    const fixturesDir = path.dirname(filePath);
    if (!fs.existsSync(fixturesDir)) {
      fs.mkdirSync(fixturesDir, { recursive: true });
    }
    
    return {
      buffer,
      filePath,
      filename,
      size: buffer.length
    };
  }

  /**
   * Create mock OpenAI Whisper API response
   */
  static createMockWhisperResponse(text = 'Test transcription', confidence = 0.97) {
    return {
      text,
      confidence,
      duration: 120.5,
      language: 'en',
      segments: [
        {
          id: 0,
          start: 0.0,
          end: 120.5,
          text,
          confidence
        }
      ]
    };
  }

  /**
   * Mock performance monitoring data
   */
  static createPerformanceMetrics(overrides = {}) {
    return {
      startTime: Date.now() - 60000,
      endTime: Date.now(),
      processingTime: 45,
      confidence: 0.97,
      audioInfo: {
        duration: 120,
        size: 5 * 1024 * 1024,
        sampleRate: 44100,
        channels: 2
      },
      systemMetrics: {
        cpuUsage: 45.2,
        memoryUsage: 128.5,
        diskIO: 12.3
      },
      ...overrides
    };
  }

  /**
   * Mock circuit breaker state for testing
   */
  static createCircuitBreakerState(state = 'CLOSED', failures = 0) {
    return {
      state,
      failures: new Array(failures).fill(Date.now()),
      lastFailureTime: failures > 0 ? Date.now() : null,
      nextAttemptTime: state === 'OPEN' ? Date.now() + 60000 : null,
      options: {
        failureThreshold: 5,
        resetTimeout: 60000,
        monitoringPeriod: 300000
      }
    };
  }

  /**
   * Create mock Express request object
   */
  static createMockRequest(overrides = {}) {
    return {
      body: {},
      params: {},
      query: {},
      file: null,
      files: [],
      headers: {
        'content-type': 'application/json'
      },
      method: 'GET',
      url: '/test',
      ...overrides
    };
  }

  /**
   * Create mock Express response object
   */
  static createMockResponse() {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      cookie: jest.fn().mockReturnThis(),
      locals: {}
    };
    return res;
  }

  /**
   * Mock FFmpeg command execution
   */
  static createMockFFmpegExecution(success = true, outputInfo = {}) {
    return {
      success,
      command: 'ffmpeg -i input.mp3 -ar 16000 -ac 1 output.wav',
      outputInfo: {
        duration: 120.5,
        sampleRate: 16000,
        channels: 1,
        format: 'wav',
        ...outputInfo
      },
      processingTime: 8500,
      originalSize: 5 * 1024 * 1024,
      processedSize: 3.2 * 1024 * 1024
    };
  }

  /**
   * Generate test audio metadata
   */
  static createAudioMetadata(overrides = {}) {
    return {
      format: {
        filename: 'test.mp3',
        nb_streams: 1,
        nb_programs: 0,
        format_name: 'mp3',
        format_long_name: 'MP2/3 (MPEG audio layer 2/3)',
        start_time: '0.000000',
        duration: '120.5',
        size: '5242880',
        bit_rate: '347621',
        probe_score: 51
      },
      streams: [
        {
          index: 0,
          codec_name: 'mp3',
          codec_long_name: 'MP3 (MPEG audio layer 3)',
          codec_type: 'audio',
          codec_time_base: '1/14112000',
          codec_tag_string: '[0][0][0][0]',
          codec_tag: '0x0000',
          sample_fmt: 'fltp',
          sample_rate: '44100',
          channels: 2,
          channel_layout: 'stereo',
          bits_per_sample: 0,
          r_frame_rate: '0/0',
          avg_frame_rate: '0/0',
          time_base: '1/14112000',
          start_pts: 0,
          start_time: '0.000000',
          duration_ts: 1701446400,
          duration: '120.5',
          bit_rate: '128000',
          disposition: {
            default: 0,
            dub: 0,
            original: 0,
            comment: 0,
            lyrics: 0,
            karaoke: 0,
            forced: 0,
            hearing_impaired: 0,
            visual_impaired: 0,
            clean_effects: 0,
            attached_pic: 0,
            timed_thumbnails: 0
          }
        }
      ],
      ...overrides
    };
  }

  /**
   * Mock retry handler configuration
   */
  static createRetryConfig(overrides = {}) {
    return {
      maxRetries: 3,
      initialDelay: 1000,
      maxDelay: 30000,
      backoffFactor: 2,
      retryableErrors: [
        'ECONNRESET',
        'ETIMEDOUT',
        'rate_limit_exceeded',
        'service_unavailable',
        'timeout'
      ],
      ...overrides
    };
  }

  /**
   * Create error objects for testing
   */
  static createTestError(type = 'GENERIC_ERROR', retryable = true) {
    const errors = {
      'RATE_LIMIT': new Error('rate_limit_exceeded'),
      'TIMEOUT': new Error('timeout occurred'),
      'AUTH_ERROR': new Error('invalid api key'),
      'FILE_NOT_FOUND': new Error('file not found'),
      'PROCESSING_ERROR': new Error('processing failed'),
      'NETWORK_ERROR': new Error('ECONNRESET'),
      'GENERIC_ERROR': new Error('unknown error')
    };

    const error = errors[type] || errors['GENERIC_ERROR'];
    error.retryable = retryable;
    error.code = type;
    
    if (type === 'RATE_LIMIT') {
      error.status = 429;
    } else if (type === 'AUTH_ERROR') {
      error.status = 401;
    } else if (type === 'FILE_NOT_FOUND') {
      error.status = 404;
    }

    return error;
  }

  /**
   * Mock slide generation result
   */
  static createMockSlideGeneration(slideCount = 5) {
    const slides = [];
    for (let i = 1; i <= slideCount; i++) {
      slides.push({
        id: `slide-${i}`,
        slideNumber: i,
        title: `Test Slide ${i}`,
        content: [
          `Bullet point 1 for slide ${i}`,
          `Bullet point 2 for slide ${i}`,
          `Bullet point 3 for slide ${i}`
        ],
        speakerNotes: `These are the speaker notes for slide ${i}. They provide context and guidance for the presenter.`,
        layout: i === 1 ? 'title' : i === slideCount ? 'conclusion' : 'content'
      });
    }

    return {
      title: 'Test Presentation: AI Development Tools',
      slides,
      totalSlides: slideCount,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Wait for condition to be true (for async testing)
   */
  static async waitForCondition(conditionFn, timeout = 5000, interval = 100) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      if (await conditionFn()) {
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    
    throw new Error(`Condition not met within ${timeout}ms`);
  }

  /**
   * Clean up test files and directories
   */
  static cleanupTestFiles() {
    const fixturesDir = path.join(__dirname, '..', 'fixtures');
    if (fs.existsSync(fixturesDir)) {
      fs.rmSync(fixturesDir, { recursive: true, force: true });
    }
  }

  /**
   * Mock job state for workflow testing
   */
  static createMockJobState(status = 'uploaded', overrides = {}) {
    return {
      fileId: 'test-file-123',
      status,
      progress: status === 'uploaded' ? 0 : status === 'processing' ? 50 : 100,
      currentStep: status === 'uploaded' ? 'File uploaded' : 
                  status === 'processing' ? 'Transcribing audio' : 'Completed',
      originalFileName: 'test.mp3',
      fileSize: 5242880,
      uploadedAt: new Date().toISOString(),
      ...overrides
    };
  }
}

module.exports = TestHelpers;