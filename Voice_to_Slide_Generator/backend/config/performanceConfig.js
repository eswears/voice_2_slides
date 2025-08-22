/**
 * Performance optimization configuration for Voice-to-Text processing
 * Targets 3-5 minute total processing time requirement
 */

class PerformanceConfig {
    constructor() {
        this.config = {
            // OpenAI Whisper optimization
            whisper: {
                // Use optimal model for speed/accuracy balance
                model: 'whisper-1',
                // Lower temperature for faster, more consistent results
                temperature: 0.0,
                // Enable compression for faster upload
                enableCompression: true,
                // Chunk large files for parallel processing
                enableChunking: false, // Disabled for files under 3 minutes
                maxChunkSize: 60 // seconds per chunk
            },

            // Audio preprocessing optimization
            audioProcessing: {
                // Target specs optimized for Whisper
                targetSampleRate: 16000,
                targetChannels: 1,
                targetFormat: 'wav',
                // Enable fast preprocessing mode
                fastMode: true,
                // Skip preprocessing if already optimal
                skipIfOptimal: true,
                // Parallel processing settings
                maxConcurrentJobs: 2
            },

            // Network optimization
            network: {
                // Connection pooling for OpenAI API
                keepAlive: true,
                maxSockets: 5,
                // Timeout settings (balance speed vs reliability)
                connectTimeout: 10000,  // 10 seconds
                requestTimeout: 120000, // 2 minutes for transcription
                // Retry optimization
                maxRetries: 2, // Reduced for speed
                retryDelay: 1000, // 1 second
                exponentialBackoff: true
            },

            // Caching and optimization
            caching: {
                // Cache audio analysis to avoid reprocessing
                enableAudioAnalysisCache: true,
                // Cache preprocessed audio temporarily
                enablePreprocessedCache: true,
                cacheExpiry: 3600000 // 1 hour
            },

            // Performance targets
            targets: {
                // Maximum processing times (seconds)
                maxTranscriptionTime: 90,
                maxPreprocessingTime: 30,
                maxTotalTime: 180, // 3 minutes total
                // Quality targets
                minConfidence: 0.95,
                maxRetryAttempts: 2
            },

            // Monitoring and optimization
            monitoring: {
                // Track performance metrics
                enableMetrics: true,
                logSlowRequests: true,
                slowRequestThreshold: 60000, // 1 minute
                // Auto-optimization based on performance
                enableAutoOptimization: true
            }
        };
    }

    /**
     * Get configuration for specific audio file
     * @param {Object} audioInfo - Audio file information
     * @returns {Object} Optimized configuration
     */
    getOptimizedConfig(audioInfo) {
        const config = JSON.parse(JSON.stringify(this.config));
        
        // Optimize based on file characteristics
        if (audioInfo.duration) {
            // For very short files, prioritize speed
            if (audioInfo.duration < 30) {
                config.whisper.temperature = 0.1; // Slightly higher for short audio
                config.network.requestTimeout = 60000; // 1 minute timeout
            }
            
            // For longer files, balance speed and accuracy
            if (audioInfo.duration > 120) {
                config.audioProcessing.fastMode = false; // More thorough processing
                config.network.requestTimeout = 180000; // 3 minute timeout
            }
        }

        // Optimize based on file size
        if (audioInfo.size) {
            const sizeMB = audioInfo.size / (1024 * 1024);
            
            // For large files, enable compression
            if (sizeMB > 10) {
                config.whisper.enableCompression = true;
                config.audioProcessing.fastMode = true;
            }
            
            // For small files, disable compression overhead
            if (sizeMB < 2) {
                config.whisper.enableCompression = false;
            }
        }

        // Optimize based on quality requirements
        if (audioInfo.sampleRate && audioInfo.sampleRate > 22050) {
            // High quality audio - can use faster processing
            config.audioProcessing.skipIfOptimal = true;
        }

        return config;
    }

    /**
     * Get performance thresholds for monitoring
     * @returns {Object} Performance thresholds
     */
    getPerformanceThresholds() {
        return {
            excellent: {
                totalTime: 30,      // ≤30 seconds
                confidence: 0.98    // ≥98%
            },
            good: {
                totalTime: 60,      // ≤1 minute
                confidence: 0.96    // ≥96%
            },
            acceptable: {
                totalTime: 180,     // ≤3 minutes
                confidence: 0.95    // ≥95%
            },
            poor: {
                totalTime: 300,     // >5 minutes
                confidence: 0.90    // <95%
            }
        };
    }

    /**
     * Get optimization strategies based on performance history
     * @param {Array} performanceHistory - Recent performance data
     * @returns {Object} Optimization recommendations
     */
    getOptimizationStrategies(performanceHistory) {
        if (!performanceHistory || performanceHistory.length === 0) {
            return { message: 'No performance history available' };
        }

        const avgTime = performanceHistory.reduce((sum, p) => sum + p.duration, 0) / performanceHistory.length;
        const avgConfidence = performanceHistory.reduce((sum, p) => sum + p.confidence, 0) / performanceHistory.length;
        
        const strategies = [];
        
        // Time optimization strategies
        if (avgTime > 120) { // > 2 minutes
            strategies.push({
                type: 'speed',
                priority: 'high',
                action: 'Enable fast preprocessing mode',
                impact: 'Reduce processing time by 20-30%'
            });
            
            strategies.push({
                type: 'speed',
                priority: 'medium',
                action: 'Reduce retry attempts',
                impact: 'Avoid timeout delays'
            });
        }
        
        // Quality optimization strategies
        if (avgConfidence < 0.96) {
            strategies.push({
                type: 'quality',
                priority: 'high',
                action: 'Enable thorough audio preprocessing',
                impact: 'Improve transcription accuracy'
            });
            
            strategies.push({
                type: 'quality',
                priority: 'medium',
                action: 'Increase Whisper temperature slightly',
                impact: 'Better handling of unclear audio'
            });
        }
        
        // Balance strategies
        if (avgTime < 60 && avgConfidence > 0.97) {
            strategies.push({
                type: 'optimization',
                priority: 'low',
                action: 'Current configuration is optimal',
                impact: 'Maintain current settings'
            });
        }

        return {
            avgTime,
            avgConfidence,
            strategies,
            recommendation: this.getRecommendation(avgTime, avgConfidence)
        };
    }

    /**
     * Get overall recommendation based on performance
     * @param {number} avgTime - Average processing time
     * @param {number} avgConfidence - Average confidence score
     * @returns {string} Recommendation
     */
    getRecommendation(avgTime, avgConfidence) {
        const thresholds = this.getPerformanceThresholds();
        
        if (avgTime <= thresholds.excellent.totalTime && avgConfidence >= thresholds.excellent.confidence) {
            return 'EXCELLENT: Performance exceeds all targets';
        } else if (avgTime <= thresholds.good.totalTime && avgConfidence >= thresholds.good.confidence) {
            return 'GOOD: Performance meets requirements with room for optimization';
        } else if (avgTime <= thresholds.acceptable.totalTime && avgConfidence >= thresholds.acceptable.confidence) {
            return 'ACCEPTABLE: Performance meets minimum requirements';
        } else {
            return 'NEEDS IMPROVEMENT: Performance below requirements';
        }
    }

    /**
     * Update configuration based on runtime performance
     * @param {Object} performanceData - Performance metrics
     */
    updateConfig(performanceData) {
        if (!this.config.monitoring.enableAutoOptimization) {
            return;
        }

        // Auto-adjust based on performance
        if (performanceData.processingTime > this.config.targets.maxTranscriptionTime) {
            // Too slow - prioritize speed
            this.config.audioProcessing.fastMode = true;
            this.config.whisper.temperature = 0.0;
            this.config.network.maxRetries = 1;
        }
        
        if (performanceData.confidence < this.config.targets.minConfidence) {
            // Low quality - prioritize accuracy
            this.config.audioProcessing.fastMode = false;
            this.config.whisper.temperature = 0.1;
        }
    }

    /**
     * Get current configuration
     * @returns {Object} Current configuration
     */
    getConfig() {
        return JSON.parse(JSON.stringify(this.config));
    }

    /**
     * Reset to default configuration
     */
    resetToDefaults() {
        this.config = new PerformanceConfig().config;
    }
}

module.exports = PerformanceConfig;