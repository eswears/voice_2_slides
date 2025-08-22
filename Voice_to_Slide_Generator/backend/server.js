const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Import services
const SlideGeneratorService = require('./services/slideGenerator');
const TranscriptionService = require('./transcriptionService');

const app = express();
const PORT = process.env.PORT || 3104;

// Middleware
app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3101',
      'http://localhost:3102',
      'http://localhost:3103',
      process.env.FRONTEND_URL
    ].filter(Boolean);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all origins for development
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Create temporary upload directory
const uploadDir = path.join(__dirname, 'temp_uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// In-memory storage for processing status
const processingJobs = new Map();

// Initialize services
const slideGenerator = new SlideGeneratorService();
const transcriptionService = new TranscriptionService();

// File validation middleware
const validateAudioFile = (req, file, cb) => {
  const allowedMimeTypes = [
    'audio/mpeg',     // MP3
    'audio/wav',      // WAV
    'audio/mp4',      // M4A/MP4
    'audio/x-m4a',    // M4A alternative
    'audio/webm',     // WebM (from browser recording)
    'audio/ogg',      // OGG Vorbis
    'video/webm',     // Some browsers use video/webm for audio
    'audio/webm; codecs=opus', // WebM with opus codec
    'audio/ogg; codecs=opus'   // OGG with opus codec
  ];
  
  console.log('Validating file:', file.originalname, 'MIME type:', file.mimetype);
  
  // Check exact match first
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
    return;
  }
  
  // Check if it starts with allowed audio types (for codec variations)
  const allowedPrefixes = ['audio/webm', 'audio/ogg', 'audio/mp4', 'video/webm'];
  const isAllowed = allowedPrefixes.some(prefix => file.mimetype.startsWith(prefix));
  
  if (isAllowed) {
    console.log('Accepted MIME type with codec:', file.mimetype);
    cb(null, true);
  } else {
    console.error('Invalid file format:', file.mimetype);
    cb(new Error(`Invalid file format: ${file.mimetype}. Only MP3, WAV, M4A, WebM, and OGG files are allowed.`), false);
  }
};

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const fileId = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${fileId}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: validateAudioFile,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'voice-to-slide-backend',
    config: {
      maxFileSize: process.env.MAX_FILE_SIZE,
      parsedMaxFileSize: parseInt(process.env.MAX_FILE_SIZE),
      port: process.env.PORT
    }
  });
});

// File upload endpoint with proper error handling
app.post('/api/upload', (req, res) => {
  console.log('Upload request received');
  upload.single('file')(req, res, async (err) => {
    if (err) {
      console.error('Upload error:', err);
      console.error('Error details:', { code: err.code, message: err.message });
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          error: 'FILE_TOO_LARGE',
          message: 'File size exceeds the maximum allowed limit'
        });
      }
      return res.status(400).json({
        success: false,
        error: 'UPLOAD_ERROR',
        message: err.message
      });
    }

    try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'NO_FILE_PROVIDED',
        message: 'No audio file was provided'
      });
    }

    const fileId = path.parse(req.file.filename).name;
    const filePath = req.file.path;
    
    // TODO: Validate audio duration using ffprobe
    // For now, we'll simulate duration validation
    const simulatedDuration = 120; // Mock duration in seconds
    
    if (simulatedDuration > (process.env.MAX_DURATION_SECONDS || 180)) {
      // Clean up uploaded file
      fs.unlinkSync(filePath);
      return res.status(400).json({
        success: false,
        error: 'FILE_TOO_LONG',
        message: 'Audio file exceeds 3-minute maximum duration'
      });
    }

    // Store job status
    processingJobs.set(fileId, {
      fileId,
      fileName: req.file.originalname,
      filePath,
      status: 'uploaded',
      progress: 0,
      currentStep: 'File uploaded successfully',
      uploadedAt: new Date().toISOString(),
      duration: simulatedDuration,
      fileSize: req.file.size
    });

    res.json({
      success: true,
      fileId,
      fileName: req.file.originalname,
      filename: req.file.filename,  // Add the actual saved filename
      duration: simulatedDuration,
      fileSize: req.file.size,
      uploadUrl: `/temp/${req.file.filename}`
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      error: 'UPLOAD_FAILED',
      message: error.message
    });
  }
  });
});

// Status endpoint
app.get('/api/status/:fileId', (req, res) => {
  const { fileId } = req.params;
  const job = processingJobs.get(fileId);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'JOB_NOT_FOUND',
      message: 'Processing job not found'
    });
  }

  res.json({
    fileId: job.fileId,
    status: job.status,
    progress: job.progress,
    currentStep: job.currentStep,
    estimatedTimeRemaining: job.estimatedTimeRemaining || 0
  });
});

// Transcription endpoint
app.post('/api/transcribe', async (req, res) => {
  try {
    const { fileId, audioPath, filename } = req.body;
    
    if (!fileId) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_REQUEST',
        message: 'fileId is required'
      });
    }

    const job = processingJobs.get(fileId);
    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'JOB_NOT_FOUND',
        message: 'Processing job not found'
      });
    }

    // Use the actual file path from the job or construct it from filename
    let actualAudioPath = job.filePath;
    if (!actualAudioPath && filename) {
      actualAudioPath = path.join(uploadDir, filename);
    } else if (!actualAudioPath && audioPath) {
      // Try to construct path from audioPath if it's a relative path
      if (audioPath.startsWith('/temp/')) {
        const fileName = audioPath.replace('/temp/', '');
        actualAudioPath = path.join(uploadDir, fileName);
      } else {
        actualAudioPath = audioPath;
      }
    }
    
    if (!actualAudioPath || !fs.existsSync(actualAudioPath)) {
      return res.status(400).json({
        success: false,
        error: 'FILE_NOT_FOUND',
        message: 'Audio file not found. Please upload the file first.'
      });
    }

    // Update job status to transcribing
    job.status = 'transcribing';
    job.progress = 25;
    job.currentStep = 'Transcribing audio with OpenAI Whisper...';
    job.estimatedTimeRemaining = 90;
    processingJobs.set(fileId, job);

    // Perform transcription (with parallel chunk processing for large files)
    const useParallel = req.body.useParallel !== false; // Default to true
    const result = await transcriptionService.transcribeAudioWithChunks(actualAudioPath, fileId, useParallel);
    
    if (result.success) {
      // Update job with transcription
      job.status = 'transcribed';
      job.progress = 50;
      job.currentStep = 'Transcription completed successfully';
      job.transcription = result.transcription;
      job.confidence = result.confidence;
      job.wordCount = result.wordCount;
      processingJobs.set(fileId, job);

      res.json(result);
    } else {
      // Handle transcription failure
      job.status = 'error';
      job.error = result;
      processingJobs.set(fileId, job);

      res.status(500).json(result);
    }

  } catch (error) {
    console.error('Transcription endpoint error:', error);
    
    const { fileId } = req.body;
    if (fileId) {
      const job = processingJobs.get(fileId);
      if (job) {
        job.status = 'error';
        job.error = {
          error: 'TRANSCRIPTION_FAILED',
          message: error.message
        };
        processingJobs.set(fileId, job);
      }
    }

    res.status(500).json({
      success: false,
      error: 'TRANSCRIPTION_FAILED',
      message: error.message,
      retryable: true
    });
  }
});

// Slide generation endpoint
app.post('/api/generate-slides', async (req, res) => {
  try {
    console.log('\n📊 === SLIDE GENERATION REQUEST ===');
    const { fileId, transcription, slideCount = null, preferences = {} } = req.body;
    
    console.log('FileId:', fileId);
    console.log('Transcription length:', transcription?.length || 0, 'characters');
    console.log('Transcription preview:', transcription?.substring(0, 200) + '...');
    console.log('Requested slide count:', slideCount || 'auto');
    console.log('Preferences:', JSON.stringify(preferences, null, 2));
    
    if (!fileId || !transcription) {
      console.error('❌ Missing required fields');
      return res.status(400).json({
        success: false,
        error: 'MISSING_REQUIRED_FIELDS',
        message: 'fileId and transcription are required'
      });
    }

    const job = processingJobs.get(fileId);
    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'JOB_NOT_FOUND',
        message: 'Processing job not found'
      });
    }

    // Update job status to generating
    job.status = 'generating';
    job.progress = 50;
    job.currentStep = 'Generating slides with AI...';
    job.estimatedTimeRemaining = 120;
    processingJobs.set(fileId, job);

    // Generate slides using Claude with preferences
    const result = await slideGenerator.generateSlides(transcription, slideCount, preferences);
    
    if (result.success) {
      // Update job with completed presentation
      job.status = 'completed';
      job.progress = 100;
      job.currentStep = 'Slides generated successfully';
      job.estimatedTimeRemaining = 0;
      job.presentation = result.presentation;
      processingJobs.set(fileId, job);

      res.json({
        success: true,
        fileId,
        presentation: result.presentation
      });
    } else {
      // Handle generation failure
      job.status = 'error';
      job.error = result;
      processingJobs.set(fileId, job);

      res.status(500).json(result);
    }

  } catch (error) {
    console.error('Slide generation endpoint error:', error);
    
    // Update job status if fileId is available
    const { fileId } = req.body;
    if (fileId) {
      const job = processingJobs.get(fileId);
      if (job) {
        job.status = 'error';
        job.error = {
          error: 'GENERATION_FAILED',
          message: error.message
        };
        processingJobs.set(fileId, job);
      }
    }

    res.status(500).json({
      success: false,
      error: 'GENERATION_FAILED',
      message: error.message || 'Failed to generate slides',
      retryable: true
    });
  }
});

// Get completed presentation endpoint
app.get('/api/presentation/:fileId', (req, res) => {
  const { fileId } = req.params;
  const job = processingJobs.get(fileId);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'JOB_NOT_FOUND',
      message: 'Processing job not found'
    });
  }

  if (job.status !== 'completed' || !job.presentation) {
    return res.status(400).json({
      success: false,
      error: 'PRESENTATION_NOT_READY',
      message: 'Presentation is not ready yet'
    });
  }

  res.json({
    success: true,
    presentation: job.presentation
  });
});

// Export endpoints for Agent-4 coordination
app.get('/api/export/:fileId/html', (req, res) => {
  const { fileId } = req.params;
  const job = processingJobs.get(fileId);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'JOB_NOT_FOUND',
      message: 'Processing job not found'
    });
  }

  if (job.status !== 'completed' || !job.presentation) {
    return res.status(400).json({
      success: false,
      error: 'PRESENTATION_NOT_READY',
      message: 'Presentation is not ready for export'
    });
  }

  // Generate basic HTML export URL
  res.json({
    success: true,
    exportUrl: `/exports/${fileId}.html`,
    presentationHtml: generatePresentationHTML(job.presentation)
  });
});

app.post('/api/export/:fileId/pdf', (req, res) => {
  const { fileId } = req.params;
  const job = processingJobs.get(fileId);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'JOB_NOT_FOUND',
      message: 'Processing job not found'
    });
  }

  if (job.status !== 'completed' || !job.presentation) {
    return res.status(400).json({
      success: false,
      error: 'PRESENTATION_NOT_READY',
      message: 'Presentation is not ready for export'
    });
  }

  // Generate PDF export URL (Agent-4 handles the actual PDF generation)
  res.json({
    success: true,
    downloadUrl: `/downloads/${fileId}.pdf`,
    fileName: `${job.presentation.title.replace(/[^a-z0-9]/gi, '_')}.pdf`
  });
});

// Helper function to generate basic HTML for export
function generatePresentationHTML(presentation) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${presentation.title}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .slide { margin-bottom: 30px; padding: 20px; border: 1px solid #ddd; }
        .slide-title { font-size: 24px; font-weight: bold; margin-bottom: 15px; }
        .content { margin-bottom: 15px; }
        .bullet-point { margin: 8px 0; }
        .speaker-notes { background: #f5f5f5; padding: 15px; margin-top: 15px; }
    </style>
</head>
<body>
    <h1>${presentation.title}</h1>
    ${presentation.slides.map(slide => `
    <div class="slide">
        <h2 class="slide-title">${slide.title}</h2>
        <div class="content">
            ${slide.content.map(point => `<div class="bullet-point">• ${point}</div>`).join('')}
        </div>
        <div class="speaker-notes">
            <strong>Speaker Notes:</strong> ${slide.speakerNotes}
        </div>
    </div>
    `).join('')}
</body>
</html>`;
}

// Serve temporary files (for testing)
app.use('/temp', express.static(uploadDir));

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'FILE_TOO_LARGE',
        message: 'File size exceeds 10MB limit'
      });
    }
  }
  
  res.status(500).json({
    success: false,
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred'
  });
});

// Cleanup function for temporary files (run every hour)
const cleanupTempFiles = () => {
  const now = Date.now();
  const maxAge = 60 * 60 * 1000; // 1 hour

  for (const [fileId, job] of processingJobs.entries()) {
    const jobAge = now - new Date(job.uploadedAt).getTime();
    if (jobAge > maxAge) {
      // Delete file and remove from jobs
      try {
        if (fs.existsSync(job.filePath)) {
          fs.unlinkSync(job.filePath);
        }
        processingJobs.delete(fileId);
        console.log(`Cleaned up expired file: ${fileId}`);
      } catch (error) {
        console.error(`Error cleaning up file ${fileId}:`, error);
      }
    }
  }
};

// Run cleanup every hour
setInterval(cleanupTempFiles, 60 * 60 * 1000);

// Start server
app.listen(PORT, () => {
  console.log(`Voice-to-Slide Backend running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Temp uploads directory: ${uploadDir}`);
});

module.exports = app;