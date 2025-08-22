const express = require('express');
const path = require('path');
const fs = require('fs');
const TranscriptionService = require('../transcriptionService');
const AudioProcessor = require('../audioProcessor');

const router = express.Router();

// Initialize services
const transcriptionService = new TranscriptionService();
const audioProcessor = new AudioProcessor();

/**
 * POST /api/transcribe
 * Transcribe audio file using OpenAI Whisper
 * 
 * Request body:
 * {
 *   "fileId": "uuid-string",
 *   "audioPath": "/temp/uuid-string.m4a"
 * }
 */
router.post('/transcribe', async (req, res) => {
    const startTime = Date.now();
    let tempProcessedFile = null;
    
    try {
        const { fileId, audioPath } = req.body;
        
        // Validate request
        if (!fileId || !audioPath) {
            return res.status(400).json({
                success: false,
                error: 'INVALID_REQUEST',
                message: 'fileId and audioPath are required'
            });
        }

        console.log(`Starting transcription process for fileId: ${fileId}`);
        
        // Validate audio file exists
        if (!fs.existsSync(audioPath)) {
            return res.status(404).json({
                success: false,
                error: 'FILE_NOT_FOUND',
                message: `Audio file not found: ${audioPath}`
            });
        }

        // Step 1: Analyze if audio needs preprocessing
        console.log('Analyzing audio file...');
        const audioAnalysis = await audioProcessor.analyzeAudioFile(audioPath);
        
        if (audioAnalysis.error) {
            return res.status(400).json({
                success: false,
                error: 'AUDIO_ANALYSIS_FAILED',
                message: audioAnalysis.message
            });
        }

        let finalAudioPath = audioPath;
        
        // Step 2: Preprocess audio if needed
        if (audioAnalysis.requiresProcessing) {
            console.log('Audio preprocessing required, optimizing for transcription...');
            
            // Create temporary processed file path
            const tempDir = path.dirname(audioPath);
            const baseName = path.basename(audioPath, path.extname(audioPath));
            tempProcessedFile = path.join(tempDir, `${baseName}_processed.wav`);
            
            const preprocessResult = await audioProcessor.preprocessAudio(audioPath, tempProcessedFile);
            
            if (!preprocessResult.success) {
                return res.status(500).json({
                    success: false,
                    error: 'PREPROCESSING_FAILED',
                    message: preprocessResult.message,
                    retryable: true
                });
            }
            
            finalAudioPath = tempProcessedFile;
            console.log(`Audio preprocessed: ${preprocessResult.sizeBefore} -> ${preprocessResult.sizeAfter} bytes`);
        } else {
            console.log('Audio file already optimized, proceeding directly to transcription');
        }

        // Step 3: Perform transcription
        console.log('Starting Whisper transcription...');
        const transcriptionResult = await transcriptionService.transcribeAudio(finalAudioPath, fileId);
        
        // Step 4: Clean up temporary files
        if (tempProcessedFile && fs.existsSync(tempProcessedFile)) {
            audioProcessor.cleanupTempFiles([tempProcessedFile]);
        }

        const totalTime = (Date.now() - startTime) / 1000;
        console.log(`Total transcription process completed in ${totalTime}s`);

        // Step 5: Return result based on API contract
        if (transcriptionResult.success) {
            // Add processing metadata
            transcriptionResult.totalProcessingTime = totalTime;
            transcriptionResult.preprocessed = audioAnalysis.requiresProcessing;
            
            return res.json(transcriptionResult);
        } else {
            return res.status(500).json(transcriptionResult);
        }

    } catch (error) {
        console.error('Transcription endpoint error:', error);
        
        // Clean up any temporary files
        if (tempProcessedFile && fs.existsSync(tempProcessedFile)) {
            audioProcessor.cleanupTempFiles([tempProcessedFile]);
        }
        
        return res.status(500).json({
            success: false,
            error: 'TRANSCRIPTION_FAILED',
            message: error.message,
            retryable: true
        });
    }
});

/**
 * GET /api/transcribe/formats
 * Get supported audio formats
 */
router.get('/formats', (req, res) => {
    try {
        const formats = transcriptionService.getSupportedFormats();
        
        res.json({
            success: true,
            supportedFormats: formats,
            maxFileSize: '24MB',
            maxDuration: '3 minutes (180 seconds)',
            recommendedFormat: 'wav, mp3, or m4a'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'SERVICE_ERROR',
            message: error.message
        });
    }
});

/**
 * POST /api/transcribe/validate
 * Validate audio file before processing
 * 
 * Request body:
 * {
 *   "audioPath": "/temp/uuid-string.m4a"
 * }
 */
router.post('/validate', async (req, res) => {
    try {
        const { audioPath } = req.body;
        
        if (!audioPath) {
            return res.status(400).json({
                success: false,
                error: 'INVALID_REQUEST',
                message: 'audioPath is required'
            });
        }

        // Validate audio file
        const validation = await transcriptionService.validateAudioFile(audioPath);
        
        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                error: 'VALIDATION_FAILED',
                message: validation.error
            });
        }

        // Analyze audio properties
        const analysis = await audioProcessor.analyzeAudioFile(audioPath);
        
        res.json({
            success: true,
            validation: validation,
            analysis: analysis,
            estimatedProcessingTime: analysis.estimatedProcessingTime || 30
        });

    } catch (error) {
        console.error('Validation endpoint error:', error);
        
        res.status(500).json({
            success: false,
            error: 'VALIDATION_ERROR',
            message: error.message
        });
    }
});

/**
 * GET /api/transcribe/health
 * Health check for transcription services
 */
router.get('/health', async (req, res) => {
    try {
        const health = {
            transcriptionService: !!process.env.OPENAI_API_KEY,
            audioProcessor: await audioProcessor.validateFFmpeg(),
            timestamp: new Date().toISOString()
        };
        
        const allHealthy = Object.values(health).every(status => status === true || typeof status === 'string');
        
        res.status(allHealthy ? 200 : 503).json({
            success: allHealthy,
            health: health,
            ready: allHealthy
        });
        
    } catch (error) {
        res.status(503).json({
            success: false,
            error: 'HEALTH_CHECK_FAILED',
            message: error.message
        });
    }
});

module.exports = router;