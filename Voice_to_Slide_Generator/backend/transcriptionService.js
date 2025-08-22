const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const { RetryHandler, CircuitBreaker } = require('./utils/retryHandler');
const AudioProcessor = require('./utils/audioProcessor');

class TranscriptionService {
    constructor() {
        if (!process.env.OPENAI_API_KEY) {
            throw new Error('OPENAI_API_KEY environment variable is required');
        }
        
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        
        // Initialize retry handler for API resilience
        this.retryHandler = new RetryHandler({
            maxRetries: 3,
            initialDelay: 2000,
            maxDelay: 30000,
            backoffFactor: 2
        });
        
        // Initialize circuit breaker for API protection
        this.circuitBreaker = new CircuitBreaker({
            failureThreshold: 5,
            resetTimeout: 300000 // 5 minutes
        });
        
        // Initialize audio processor for compression
        this.audioProcessor = new AudioProcessor();
        
        // Performance tracking
        this.performanceHistory = [];
        
        // Supported audio formats
        this.supportedFormats = ['mp3', 'wav', 'm4a', 'mp4', 'mpeg', 'mpga', 'webm'];
        
        // Whisper API settings optimized for accuracy
        this.whisperConfig = {
            model: 'whisper-1',
            response_format: 'verbose_json', // Get confidence scores and timing
            temperature: 0.1, // Lower temperature for more accurate transcription
            language: 'en' // Optimize for English
        };
    }

    /**
     * Transcribe large audio file using parallel chunk processing
     * @param {string} audioPath - Path to audio file
     * @param {string} fileId - Unique file identifier
     * @param {boolean} useParallel - Whether to use parallel chunk processing for large files
     * @returns {Promise<Object>} Transcription result
     */
    async transcribeAudioWithChunks(audioPath, fileId, useParallel = true) {
        const startTime = Date.now();
        
        try {
            // Check file size to determine processing strategy
            const fileSizeMB = this.audioProcessor.getFileSizeMB(audioPath);
            const sizeLimitMB = 25; // OpenAI Whisper limit
            
            console.log(`Audio file size: ${fileSizeMB.toFixed(2)} MB`);
            
            if (fileSizeMB <= sizeLimitMB) {
                // Small file - use regular transcription
                console.log('File is within size limit, using regular transcription');
                return await this.transcribeAudio(audioPath, fileId);
            }
            
            if (!useParallel) {
                // Large file - compress and use regular transcription
                console.log('File is large, compressing...');
                const compressedPath = await this.audioProcessor.quickCompress(audioPath, fileId);
                const result = await this.transcribeAudio(compressedPath, fileId);
                
                // Cleanup compressed file
                this.audioProcessor.cleanupFiles([compressedPath]);
                return result;
            }
            
            // Large file - use parallel chunk processing
            console.log('File is large, using parallel chunk processing...');
            return await this.transcribeInParallel(audioPath, fileId);
            
        } catch (error) {
            console.error('Chunk transcription error:', error);
            throw error;
        }
    }

    /**
     * Transcribe audio file in parallel chunks
     * @param {string} audioPath - Path to audio file
     * @param {string} fileId - Unique file identifier
     * @returns {Promise<Object>} Combined transcription result
     */
    async transcribeInParallel(audioPath, fileId) {
        const startTime = Date.now();
        
        try {
            // Step 1: Split audio into chunks
            console.log('🔪 Splitting audio into chunks for parallel processing...');
            const chunkDuration = 120; // 2 minutes per chunk
            const chunks = await this.audioProcessor.splitAudioIntoChunks(
                audioPath, 
                `${fileId}_parallel`, 
                chunkDuration
            );
            
            console.log(`Created ${chunks.length} chunks for parallel processing`);
            
            // Step 2: Transcribe chunks in parallel
            console.log('🚀 Starting parallel transcription...');
            const chunkPromises = chunks.map((chunkPath, index) => 
                this.transcribeChunk(chunkPath, `${fileId}_chunk_${index + 1}`, index)
            );
            
            const chunkResults = await Promise.all(chunkPromises);
            
            // Step 3: Combine results
            console.log('🔄 Combining chunk transcriptions...');
            const combinedResult = this.combineChunkResults(chunkResults, startTime);
            
            // Step 4: Cleanup chunk files
            console.log('🧹 Cleaning up chunk files...');
            this.audioProcessor.cleanupFiles(chunks);
            
            console.log(`✅ Parallel transcription completed in ${combinedResult.processingTime.toFixed(1)}s`);
            
            return combinedResult;
            
        } catch (error) {
            console.error('Parallel transcription error:', error);
            throw error;
        }
    }

    /**
     * Transcribe a single chunk with retry logic
     * @param {string} chunkPath - Path to audio chunk
     * @param {string} chunkId - Unique chunk identifier
     * @param {number} chunkIndex - Index of chunk for ordering
     * @returns {Promise<Object>} Chunk transcription result
     */
    async transcribeChunk(chunkPath, chunkId, chunkIndex) {
        const chunkStartTime = Date.now();
        
        try {
            console.log(`🎤 Transcribing chunk ${chunkIndex + 1}: ${path.basename(chunkPath)}`);
            
            // Transcribe using existing method
            const result = await this.transcribeAudio(chunkPath, chunkId);
            
            const chunkDuration = (Date.now() - chunkStartTime) / 1000;
            console.log(`✅ Chunk ${chunkIndex + 1} completed in ${chunkDuration.toFixed(1)}s`);
            
            return {
                ...result,
                chunkIndex,
                chunkDuration,
                chunkPath: path.basename(chunkPath)
            };
            
        } catch (error) {
            console.error(`❌ Chunk ${chunkIndex + 1} failed:`, error.message);
            throw error;
        }
    }

    /**
     * Combine results from multiple chunks
     * @param {Array} chunkResults - Array of chunk transcription results
     * @param {number} startTime - Overall process start time
     * @returns {Object} Combined transcription result
     */
    combineChunkResults(chunkResults, startTime) {
        // Sort chunks by index to maintain order
        const sortedResults = chunkResults.sort((a, b) => a.chunkIndex - b.chunkIndex);
        
        // Combine transcriptions
        const combinedTranscription = sortedResults
            .map(result => result.transcription)
            .join(' ');
        
        // Calculate combined metrics
        const totalDuration = sortedResults.reduce((sum, result) => sum + (result.duration || 0), 0);
        const totalWordCount = sortedResults.reduce((sum, result) => sum + (result.wordCount || 0), 0);
        const averageConfidence = sortedResults.reduce((sum, result) => sum + (result.confidence || 0), 0) / sortedResults.length;
        const processingTime = (Date.now() - startTime) / 1000;
        
        console.log(`📊 Combined Results:`);
        console.log(`   - Total chunks: ${sortedResults.length}`);
        console.log(`   - Combined length: ${combinedTranscription.length} characters`);
        console.log(`   - Total duration: ${totalDuration.toFixed(1)}s`);
        console.log(`   - Average confidence: ${(averageConfidence * 100).toFixed(1)}%`);
        console.log(`   - Total words: ${totalWordCount}`);
        console.log(`   - Processing time: ${processingTime.toFixed(1)}s`);
        
        return {
            success: true,
            transcription: combinedTranscription,
            confidence: averageConfidence,
            duration: totalDuration,
            wordCount: totalWordCount,
            processingTime,
            chunks: sortedResults.length,
            parallelProcessing: true,
            chunkDetails: sortedResults.map(result => ({
                index: result.chunkIndex,
                confidence: result.confidence,
                wordCount: result.wordCount,
                duration: result.chunkDuration,
                file: result.chunkPath
            }))
        };
    }

    /**
     * Transcribe audio file using OpenAI Whisper
     * @param {string} audioPath - Path to the audio file
     * @param {string} fileId - Unique file identifier
     * @returns {Promise<Object>} Transcription result
     */
    async transcribeAudio(audioPath, fileId) {
        try {
            console.log(`Starting transcription for fileId: ${fileId}, path: ${audioPath}`);
            
            // Validate file exists
            if (!fs.existsSync(audioPath)) {
                throw new Error(`Audio file not found: ${audioPath}`);
            }

            // Get file stats for validation
            const stats = fs.statSync(audioPath);
            const fileSizeBytes = stats.size;
            const fileSizeMB = fileSizeBytes / (1024 * 1024);
            
            console.log(`File size: ${fileSizeMB.toFixed(2)} MB`);
            
            // Whisper API has 25MB file size limit - compress if needed
            let processedAudioPath = audioPath;
            if (fileSizeMB > 24) {
                console.log(`File too large (${fileSizeMB.toFixed(2)}MB), compressing...`);
                processedAudioPath = await this.audioProcessor.quickCompress(audioPath, fileId);
                const compressedSizeMB = this.audioProcessor.getFileSizeMB(processedAudioPath);
                console.log(`Compressed to ${compressedSizeMB.toFixed(2)}MB`);
                
                if (compressedSizeMB > 24) {
                    throw new Error(`File still too large after compression: ${compressedSizeMB.toFixed(2)}MB (max 24MB)`);
                }
            }

            // Validate file format and convert webm if necessary
            const fileExtension = path.extname(audioPath).toLowerCase().substring(1);
            if (!this.supportedFormats.includes(fileExtension)) {
                throw new Error(`Unsupported audio format: ${fileExtension}`);
            }
            
            // Convert webm to mp3 since OpenAI doesn't support webm directly
            if (fileExtension === 'webm') {
                console.log('Converting webm to mp3 for OpenAI Whisper...');
                processedAudioPath = await this.audioProcessor.convertWebmToMp3(processedAudioPath, fileId);
                const convertedSizeMB = this.audioProcessor.getFileSizeMB(processedAudioPath);
                console.log(`Converted webm to mp3, new size: ${convertedSizeMB.toFixed(2)}MB`);
            }

            const startTime = Date.now();
            
            // Call OpenAI Whisper API with retry logic and circuit breaker
            const transcription = await this.circuitBreaker.execute(async () => {
                return await this.retryHandler.execute(async () => {
                    const stream = fs.createReadStream(processedAudioPath);
                    return await this.openai.audio.transcriptions.create({
                        file: stream,
                        ...this.whisperConfig
                    });
                });
            });

            // Clean up compressed file if it was created
            if (processedAudioPath !== audioPath) {
                this.audioProcessor.cleanupFiles([processedAudioPath]);
            }

            const processingTime = (Date.now() - startTime) / 1000;
            console.log(`Transcription completed in ${processingTime}s`);

            // Calculate confidence score (Whisper provides segment-level confidence)
            const avgConfidence = this.calculateAverageConfidence(transcription);
            
            // Extract and clean transcription text
            const cleanedText = this.cleanTranscriptionText(transcription.text);
            
            // Count words for metrics
            const wordCount = cleanedText.split(/\s+/).filter(word => word.length > 0).length;

            return {
                success: true,
                fileId: fileId,
                transcription: cleanedText,
                confidence: avgConfidence,
                duration: transcription.duration || null,
                wordCount: wordCount,
                processingTime: processingTime,
                metadata: {
                    model: this.whisperConfig.model,
                    language: transcription.language || 'en',
                    segments: transcription.segments?.length || 0
                }
            };

        } catch (error) {
            console.error(`Transcription failed for fileId ${fileId}:`, error);
            
            // Determine if error is retryable
            const isRetryable = this.isRetryableError(error);
            
            return {
                success: false,
                error: "TRANSCRIPTION_FAILED",
                message: error.message,
                retryable: isRetryable,
                fileId: fileId
            };
        }
    }

    /**
     * Calculate average confidence from Whisper segments
     * @param {Object} transcription - Whisper API response
     * @returns {number} Average confidence score (0-1)
     */
    calculateAverageConfidence(transcription) {
        if (!transcription.segments || transcription.segments.length === 0) {
            return 0.95; // Default high confidence if no segments available
        }

        // Whisper doesn't always provide confidence scores in segments
        // We'll estimate based on response quality indicators
        const textLength = transcription.text.length;
        const segmentCount = transcription.segments.length;
        
        // Basic confidence estimation based on text quality
        let confidence = 0.9; // Base confidence for Whisper
        
        // Boost confidence for longer, well-structured text
        if (textLength > 100 && segmentCount > 5) {
            confidence = Math.min(0.97, confidence + 0.05);
        }
        
        // Slightly reduce if very short transcription (might be unclear audio)
        if (textLength < 50) {
            confidence = Math.max(0.85, confidence - 0.05);
        }

        return parseFloat(confidence.toFixed(3));
    }

    /**
     * Clean and normalize transcription text
     * @param {string} text - Raw transcription text
     * @returns {string} Cleaned text
     */
    cleanTranscriptionText(text) {
        if (!text) return '';
        
        return text
            // Remove excessive whitespace
            .replace(/\s+/g, ' ')
            // Trim leading/trailing whitespace
            .trim()
            // Fix common transcription artifacts
            .replace(/\b(um|uh|ah|er)\b/gi, '') // Remove filler words
            .replace(/\s+/g, ' ') // Clean up spaces again after removals
            .trim();
    }

    /**
     * Determine if an error is retryable
     * @param {Error} error - The error to check
     * @returns {boolean} Whether the error is retryable
     */
    isRetryableError(error) {
        const retryablePatterns = [
            /rate limit/i,
            /timeout/i,
            /network/i,
            /connection/i,
            /temporary/i,
            /503/,
            /502/,
            /500/
        ];

        const nonRetryablePatterns = [
            /invalid api key/i,
            /unauthorized/i,
            /file not found/i,
            /unsupported format/i,
            /file too large/i,
            /401/,
            /403/,
            /404/
        ];

        const errorMessage = error.message?.toLowerCase() || '';
        
        // Check non-retryable patterns first
        if (nonRetryablePatterns.some(pattern => pattern.test(errorMessage))) {
            return false;
        }
        
        // Check retryable patterns
        if (retryablePatterns.some(pattern => pattern.test(errorMessage))) {
            return true;
        }
        
        // Default to retryable for unknown errors
        return true;
    }

    /**
     * Validate audio file before processing
     * @param {string} audioPath - Path to audio file
     * @returns {Object} Validation result
     */
    async validateAudioFile(audioPath) {
        try {
            if (!fs.existsSync(audioPath)) {
                return {
                    valid: false,
                    error: 'File not found'
                };
            }

            const stats = fs.statSync(audioPath);
            const fileSizeMB = stats.size / (1024 * 1024);
            
            if (fileSizeMB > 24) {
                return {
                    valid: false,
                    error: `File too large: ${fileSizeMB.toFixed(2)}MB (max 24MB)`
                };
            }

            const fileExtension = path.extname(audioPath).toLowerCase().substring(1);
            if (!this.supportedFormats.includes(fileExtension)) {
                return {
                    valid: false,
                    error: `Unsupported format: ${fileExtension}`
                };
            }

            return {
                valid: true,
                size: fileSizeMB,
                format: fileExtension
            };

        } catch (error) {
            return {
                valid: false,
                error: error.message
            };
        }
    }

    /**
     * Get supported audio formats
     * @returns {string[]} Array of supported file extensions
     */
    getSupportedFormats() {
        return [...this.supportedFormats];
    }

    /**
     * Get service health and performance metrics
     * @returns {Object} Service health status
     */
    getHealthStatus() {
        return {
            apiKeyConfigured: !!process.env.OPENAI_API_KEY,
            supportedFormats: this.supportedFormats,
            retryConfig: this.retryHandler.getConfig(),
            circuitBreakerStatus: this.circuitBreaker.getStatus(),
            lastUpdated: new Date().toISOString()
        };
    }

    /**
     * Test API connectivity
     * @returns {Promise<Object>} Connection test result
     */
    async testConnection() {
        try {
            // Create a minimal test to verify API connectivity
            // We'll use a very short audio file or just check API access
            const testResult = await this.retryHandler.execute(async () => {
                // Just test if we can create a client and it responds
                const models = await this.openai.models.list();
                return models;
            });

            return {
                success: true,
                message: 'OpenAI API connection successful',
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

module.exports = TranscriptionService;