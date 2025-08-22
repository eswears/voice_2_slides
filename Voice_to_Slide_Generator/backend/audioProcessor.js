const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class AudioProcessor {
    constructor() {
        // Audio processing settings optimized for speech transcription
        this.processingConfig = {
            // Target sample rate for optimal Whisper performance
            sampleRate: 16000,
            // Mono channel for speech (reduces file size, improves accuracy)
            channels: 1,
            // Audio codec for conversion
            codec: 'pcm_s16le',
            // Format for temporary files
            tempFormat: 'wav',
            // Audio filters for speech optimization
            filters: [
                'highpass=f=80',      // Remove low-frequency noise
                'lowpass=f=8000',     // Remove high-frequency noise (speech is typically < 8kHz)
                'volume=1.5',         // Slight volume boost
                'dynaudnorm'          // Dynamic audio normalization
            ]
        };
    }

    /**
     * Preprocess audio file for optimal transcription
     * @param {string} inputPath - Path to original audio file
     * @param {string} outputPath - Path for processed audio file
     * @returns {Promise<Object>} Processing result
     */
    async preprocessAudio(inputPath, outputPath) {
        try {
            console.log(`Preprocessing audio: ${inputPath} -> ${outputPath}`);
            
            // Validate input file
            if (!fs.existsSync(inputPath)) {
                throw new Error(`Input file not found: ${inputPath}`);
            }

            const startTime = Date.now();
            
            // Get original file info
            const originalInfo = await this.getAudioInfo(inputPath);
            console.log(`Original audio: ${originalInfo.duration}s, ${originalInfo.sampleRate}Hz, ${originalInfo.channels} channels`);

            // Build FFmpeg command for audio optimization
            const ffmpegCommand = this.buildFFmpegCommand(inputPath, outputPath);
            
            console.log(`Running FFmpeg: ${ffmpegCommand}`);
            
            // Execute FFmpeg preprocessing
            await execAsync(ffmpegCommand);
            
            // Verify output file was created
            if (!fs.existsSync(outputPath)) {
                throw new Error('Audio preprocessing failed - output file not created');
            }

            // Get processed file info
            const processedInfo = await this.getAudioInfo(outputPath);
            const processingTime = (Date.now() - startTime) / 1000;
            
            console.log(`Processed audio: ${processedInfo.duration}s, ${processedInfo.sampleRate}Hz, ${processedInfo.channels} channels`);
            console.log(`Preprocessing completed in ${processingTime}s`);

            return {
                success: true,
                originalFile: inputPath,
                processedFile: outputPath,
                processingTime: processingTime,
                originalInfo: originalInfo,
                processedInfo: processedInfo,
                sizeBefore: fs.statSync(inputPath).size,
                sizeAfter: fs.statSync(outputPath).size
            };

        } catch (error) {
            console.error('Audio preprocessing failed:', error);
            
            // Clean up partial output file if it exists
            if (fs.existsSync(outputPath)) {
                fs.unlinkSync(outputPath);
            }
            
            return {
                success: false,
                error: 'PREPROCESSING_FAILED',
                message: error.message,
                originalFile: inputPath
            };
        }
    }

    /**
     * Build FFmpeg command for audio preprocessing
     * @param {string} inputPath - Input file path
     * @param {string} outputPath - Output file path
     * @returns {string} FFmpeg command
     */
    buildFFmpegCommand(inputPath, outputPath) {
        const config = this.processingConfig;
        
        // Escape file paths for shell command
        const escapedInput = `"${inputPath}"`;
        const escapedOutput = `"${outputPath}"`;
        
        // Build audio filter chain
        const filterChain = config.filters.join(',');
        
        return [
            'ffmpeg',
            '-i', escapedInput,
            '-y', // Overwrite output file
            '-ar', config.sampleRate,
            '-ac', config.channels,
            '-c:a', config.codec,
            '-af', `"${filterChain}"`,
            '-f', config.tempFormat,
            escapedOutput
        ].join(' ');
    }

    /**
     * Get audio file information using FFprobe
     * @param {string} filePath - Path to audio file
     * @returns {Promise<Object>} Audio file information
     */
    async getAudioInfo(filePath) {
        try {
            const command = `ffprobe -v quiet -print_format json -show_format -show_streams "${filePath}"`;
            const { stdout } = await execAsync(command);
            const info = JSON.parse(stdout);
            
            // Find audio stream
            const audioStream = info.streams.find(stream => stream.codec_type === 'audio');
            
            if (!audioStream) {
                throw new Error('No audio stream found in file');
            }

            return {
                duration: parseFloat(info.format.duration),
                bitRate: parseInt(info.format.bit_rate),
                sampleRate: parseInt(audioStream.sample_rate),
                channels: parseInt(audioStream.channels),
                codec: audioStream.codec_name,
                format: info.format.format_name
            };

        } catch (error) {
            throw new Error(`Failed to get audio info: ${error.message}`);
        }
    }

    /**
     * Check if audio file needs preprocessing
     * @param {string} filePath - Path to audio file
     * @returns {Promise<Object>} Analysis result
     */
    async analyzeAudioFile(filePath) {
        try {
            const info = await this.getAudioInfo(filePath);
            const config = this.processingConfig;
            
            const needsProcessing = {
                sampleRate: info.sampleRate !== config.sampleRate,
                channels: info.channels !== config.channels,
                format: !['wav', 'pcm'].includes(info.codec.toLowerCase()),
                duration: info.duration > 180 // Flag if over 3 minutes
            };

            const requiresProcessing = Object.values(needsProcessing).some(Boolean);
            
            return {
                requiresProcessing,
                currentInfo: info,
                targetInfo: {
                    sampleRate: config.sampleRate,
                    channels: config.channels,
                    format: config.tempFormat
                },
                issues: needsProcessing,
                estimatedProcessingTime: this.estimateProcessingTime(info.duration)
            };

        } catch (error) {
            return {
                error: true,
                message: error.message
            };
        }
    }

    /**
     * Estimate audio processing time based on duration
     * @param {number} duration - Audio duration in seconds
     * @returns {number} Estimated processing time in seconds
     */
    estimateProcessingTime(duration) {
        // FFmpeg typically processes audio at 10-20x real-time speed
        // Add buffer for complex filters
        const baseProcessingRatio = 0.1; // 10x faster than real-time
        const filterOverhead = 0.02; // 2% overhead for filters
        
        return Math.ceil(duration * (baseProcessingRatio + filterOverhead));
    }

    /**
     * Validate that FFmpeg is available
     * @returns {Promise<boolean>} Whether FFmpeg is available
     */
    async validateFFmpeg() {
        try {
            await execAsync('ffmpeg -version');
            await execAsync('ffprobe -version');
            return true;
        } catch (error) {
            console.error('FFmpeg not available:', error.message);
            return false;
        }
    }

    /**
     * Clean up temporary files
     * @param {string[]} filePaths - Array of file paths to clean up
     */
    cleanupTempFiles(filePaths) {
        filePaths.forEach(filePath => {
            try {
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log(`Cleaned up temp file: ${filePath}`);
                }
            } catch (error) {
                console.error(`Failed to cleanup ${filePath}:`, error.message);
            }
        });
    }

    /**
     * Get processing configuration
     * @returns {Object} Current processing configuration
     */
    getConfig() {
        return { ...this.processingConfig };
    }

    /**
     * Update processing configuration
     * @param {Object} newConfig - New configuration options
     */
    updateConfig(newConfig) {
        this.processingConfig = { ...this.processingConfig, ...newConfig };
    }
}

module.exports = AudioProcessor;