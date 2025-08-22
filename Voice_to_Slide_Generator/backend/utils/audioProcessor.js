const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class AudioProcessor {
    constructor() {
        this.outputDir = path.join(__dirname, '..', 'temp_processed');
        
        // Create output directory if it doesn't exist
        if (!fs.existsSync(this.outputDir)) {
            fs.mkdirSync(this.outputDir, { recursive: true });
        }
    }

    /**
     * Compress audio file to reduce size while maintaining quality for transcription
     * @param {string} inputPath - Path to input audio file
     * @param {string} outputFileName - Name for output file
     * @returns {Promise<string>} Path to compressed file
     */
    async compressAudio(inputPath, outputFileName) {
        return new Promise((resolve, reject) => {
            const outputPath = path.join(this.outputDir, outputFileName);
            
            // Use ffmpeg to compress audio aggressively for speech transcription:
            // - Convert to MP3 format
            // - Very low bitrate (32kbps) for maximum compression
            // - Single channel (mono) for speech
            // - Lower sample rate for speech
            const ffmpegArgs = [
                '-i', inputPath,
                '-acodec', 'mp3',
                '-ab', '32k',
                '-ac', '1',
                '-ar', '16000',
                '-y', // Overwrite output file
                outputPath
            ];

            console.log('Compressing audio with ffmpeg:', ffmpegArgs.join(' '));

            const ffmpeg = spawn('ffmpeg', ffmpegArgs);
            
            let errorOutput = '';
            
            ffmpeg.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    console.log(`Audio compression successful: ${outputPath}`);
                    resolve(outputPath);
                } else {
                    console.error('FFmpeg error output:', errorOutput);
                    reject(new Error(`Audio compression failed with code ${code}`));
                }
            });

            ffmpeg.on('error', (error) => {
                reject(new Error(`Failed to start ffmpeg: ${error.message}`));
            });
        });
    }

    /**
     * Split large audio file into chunks for processing
     * @param {string} inputPath - Path to input audio file
     * @param {string} baseFileName - Base name for chunk files
     * @param {number} chunkDurationSeconds - Duration of each chunk in seconds
     * @returns {Promise<string[]>} Array of chunk file paths
     */
    async splitAudioIntoChunks(inputPath, baseFileName, chunkDurationSeconds = 120) {
        return new Promise((resolve, reject) => {
            const chunks = [];
            
            // First, get audio duration
            const ffprobeArgs = [
                '-v', 'quiet',
                '-show_entries', 'format=duration',
                '-of', 'csv=p=0',
                inputPath
            ];

            const ffprobe = spawn('ffprobe', ffprobeArgs);
            let durationOutput = '';

            ffprobe.stdout.on('data', (data) => {
                durationOutput += data.toString();
            });

            ffprobe.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error('Failed to get audio duration'));
                    return;
                }

                const totalDuration = parseFloat(durationOutput.trim());
                const numChunks = Math.ceil(totalDuration / chunkDurationSeconds);

                console.log(`Splitting ${totalDuration}s audio into ${numChunks} chunks of ${chunkDurationSeconds}s each`);

                // Create chunks
                const chunkPromises = [];
                for (let i = 0; i < numChunks; i++) {
                    const startTime = i * chunkDurationSeconds;
                    const chunkFileName = `${baseFileName}_chunk_${i + 1}.mp3`;
                    
                    chunkPromises.push(this.createAudioChunk(inputPath, chunkFileName, startTime, chunkDurationSeconds));
                }

                Promise.all(chunkPromises)
                    .then(resolve)
                    .catch(reject);
            });
        });
    }

    /**
     * Create a single audio chunk
     * @param {string} inputPath - Input file path
     * @param {string} chunkFileName - Output chunk filename
     * @param {number} startTime - Start time in seconds
     * @param {number} duration - Duration in seconds
     * @returns {Promise<string>} Path to created chunk
     */
    async createAudioChunk(inputPath, chunkFileName, startTime, duration) {
        return new Promise((resolve, reject) => {
            const outputPath = path.join(this.outputDir, chunkFileName);
            
            const ffmpegArgs = [
                '-i', inputPath,
                '-ss', startTime.toString(),
                '-t', duration.toString(),
                '-acodec', 'mp3',
                '-ab', '64k',
                '-ac', '1',
                '-ar', '16000',
                '-y',
                outputPath
            ];

            const ffmpeg = spawn('ffmpeg', ffmpegArgs);
            
            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    resolve(outputPath);
                } else {
                    reject(new Error(`Chunk creation failed with code ${code}`));
                }
            });

            ffmpeg.on('error', (error) => {
                reject(new Error(`Failed to create chunk: ${error.message}`));
            });
        });
    }

    /**
     * Convert webm audio to mp3 format
     * @param {string} inputPath - Path to webm file
     * @param {string} fileId - File ID for naming
     * @returns {Promise<string>} Path to converted mp3 file
     */
    async convertWebmToMp3(inputPath, fileId) {
        return new Promise((resolve, reject) => {
            const outputFileName = `${fileId}_converted.mp3`;
            const outputPath = path.join(this.outputDir, outputFileName);
            
            // Convert webm to mp3 with standard settings for speech
            const ffmpegArgs = [
                '-i', inputPath,
                '-acodec', 'mp3',
                '-ab', '128k', // Standard bitrate for good quality
                '-ac', '1',     // Mono for speech
                '-ar', '16000', // Sample rate optimized for speech
                '-y',           // Overwrite if exists
                outputPath
            ];
            
            console.log(`Converting webm to mp3: ${inputPath} -> ${outputPath}`);
            
            const ffmpeg = spawn('ffmpeg', ffmpegArgs);
            
            let errorOutput = '';
            
            ffmpeg.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });
            
            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    console.log(`Webm to mp3 conversion successful: ${outputPath}`);
                    resolve(outputPath);
                } else {
                    console.error('FFmpeg error output:', errorOutput);
                    reject(new Error(`Webm conversion failed with code ${code}`));
                }
            });
            
            ffmpeg.on('error', (error) => {
                reject(new Error(`Failed to start ffmpeg for webm conversion: ${error.message}`));
            });
        });
    }

    /**
     * Simple compression for files that are just over the limit
     * @param {string} inputPath - Input audio file
     * @param {string} fileId - File ID for naming
     * @returns {Promise<string>} Path to compressed file
     */
    async quickCompress(inputPath, fileId) {
        const compressedFileName = `${fileId}_compressed.mp3`;
        return this.compressAudio(inputPath, compressedFileName);
    }

    /**
     * Clean up processed files
     * @param {string[]} filePaths - Array of file paths to delete
     */
    cleanupFiles(filePaths) {
        filePaths.forEach(filePath => {
            try {
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log(`Cleaned up: ${filePath}`);
                }
            } catch (error) {
                console.error(`Failed to cleanup ${filePath}:`, error);
            }
        });
    }

    /**
     * Get file size in MB
     * @param {string} filePath - Path to file
     * @returns {number} File size in MB
     */
    getFileSizeMB(filePath) {
        const stats = fs.statSync(filePath);
        return stats.size / (1024 * 1024);
    }
}

module.exports = AudioProcessor;