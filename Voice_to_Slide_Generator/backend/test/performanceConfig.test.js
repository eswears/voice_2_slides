/**
 * Unit Tests for PerformanceConfig
 * Tests performance optimization and configuration management
 */

const PerformanceConfig = require('../config/performanceConfig');

describe('PerformanceConfig', () => {
    let performanceConfig;

    beforeEach(() => {
        performanceConfig = new PerformanceConfig();
    });

    describe('Constructor', () => {
        test('should initialize with default configuration', () => {
            const config = performanceConfig.getConfig();
            
            expect(config.whisper).toBeDefined();
            expect(config.audioProcessing).toBeDefined();
            expect(config.network).toBeDefined();
            expect(config.caching).toBeDefined();
            expect(config.targets).toBeDefined();
            expect(config.monitoring).toBeDefined();
        });

        test('should have correct default values', () => {
            const config = performanceConfig.getConfig();
            
            expect(config.whisper.model).toBe('whisper-1');
            expect(config.whisper.temperature).toBe(0.0);
            expect(config.audioProcessing.targetSampleRate).toBe(16000);
            expect(config.audioProcessing.targetChannels).toBe(1);
            expect(config.targets.maxTranscriptionTime).toBe(90);
            expect(config.targets.minConfidence).toBe(0.95);
        });
    });

    describe('getOptimizedConfig', () => {
        test('should optimize for short duration files', () => {
            const audioInfo = {
                duration: 20, // Very short
                size: 1024 * 1024 // 1MB
            };
            
            const optimized = performanceConfig.getOptimizedConfig(audioInfo);
            
            expect(optimized.whisper.temperature).toBe(0.1); // Slightly higher for short audio
            expect(optimized.network.requestTimeout).toBe(60000); // 1 minute timeout
        });

        test('should optimize for long duration files', () => {
            const audioInfo = {
                duration: 150, // 2.5 minutes
                size: 10 * 1024 * 1024 // 10MB
            };
            
            const optimized = performanceConfig.getOptimizedConfig(audioInfo);
            
            expect(optimized.audioProcessing.fastMode).toBe(false); // More thorough processing
            expect(optimized.network.requestTimeout).toBe(180000); // 3 minute timeout
        });

        test('should enable compression for large files', () => {
            const audioInfo = {
                duration: 120,
                size: 15 * 1024 * 1024 // 15MB
            };
            
            const optimized = performanceConfig.getOptimizedConfig(audioInfo);
            
            expect(optimized.whisper.enableCompression).toBe(true);
            expect(optimized.audioProcessing.fastMode).toBe(true);
        });

        test('should disable compression for small files', () => {
            const audioInfo = {
                duration: 60,
                size: 1 * 1024 * 1024 // 1MB
            };
            
            const optimized = performanceConfig.getOptimizedConfig(audioInfo);
            
            expect(optimized.whisper.enableCompression).toBe(false);
        });

        test('should optimize for high quality audio', () => {
            const audioInfo = {
                duration: 120,
                sampleRate: 48000, // High quality
                size: 5 * 1024 * 1024
            };
            
            const optimized = performanceConfig.getOptimizedConfig(audioInfo);
            
            expect(optimized.audioProcessing.skipIfOptimal).toBe(true);
        });

        test('should handle missing audio info gracefully', () => {
            const audioInfo = {}; // Empty info
            
            const optimized = performanceConfig.getOptimizedConfig(audioInfo);
            
            expect(optimized).toBeDefined();
            expect(optimized.whisper).toBeDefined();
            expect(optimized.audioProcessing).toBeDefined();
        });
    });

    describe('getPerformanceThresholds', () => {
        test('should return performance thresholds', () => {
            const thresholds = performanceConfig.getPerformanceThresholds();
            
            expect(thresholds.excellent).toBeDefined();
            expect(thresholds.good).toBeDefined();
            expect(thresholds.acceptable).toBeDefined();
            expect(thresholds.poor).toBeDefined();
            
            expect(thresholds.excellent.totalTime).toBe(30);
            expect(thresholds.excellent.confidence).toBe(0.98);
            expect(thresholds.acceptable.totalTime).toBe(180);
            expect(thresholds.acceptable.confidence).toBe(0.95);
        });

        test('should have progressive thresholds', () => {
            const thresholds = performanceConfig.getPerformanceThresholds();
            
            expect(thresholds.excellent.totalTime).toBeLessThan(thresholds.good.totalTime);
            expect(thresholds.good.totalTime).toBeLessThan(thresholds.acceptable.totalTime);
            expect(thresholds.acceptable.totalTime).toBeLessThan(thresholds.poor.totalTime);
            
            expect(thresholds.excellent.confidence).toBeGreaterThan(thresholds.good.confidence);
            expect(thresholds.good.confidence).toBeGreaterThan(thresholds.acceptable.confidence);
        });
    });

    describe('getOptimizationStrategies', () => {
        test('should handle empty performance history', () => {
            const strategies = performanceConfig.getOptimizationStrategies([]);
            
            expect(strategies.message).toContain('No performance history available');
        });

        test('should recommend speed improvements for slow performance', () => {
            const slowHistory = [
                { duration: 150, confidence: 0.96 },
                { duration: 140, confidence: 0.97 },
                { duration: 130, confidence: 0.95 }
            ];
            
            const strategies = performanceConfig.getOptimizationStrategies(slowHistory);
            
            expect(strategies.avgTime).toBeGreaterThan(120);
            expect(strategies.strategies).toBeDefined();
            expect(strategies.strategies.some(s => s.type === 'speed')).toBe(true);
        });

        test('should recommend quality improvements for low confidence', () => {
            const lowQualityHistory = [
                { duration: 60, confidence: 0.92 },
                { duration: 70, confidence: 0.94 },
                { duration: 50, confidence: 0.93 }
            ];
            
            const strategies = performanceConfig.getOptimizationStrategies(lowQualityHistory);
            
            expect(strategies.avgConfidence).toBeLessThan(0.96);
            expect(strategies.strategies).toBeDefined();
            expect(strategies.strategies.some(s => s.type === 'quality')).toBe(true);
        });

        test('should indicate optimal performance', () => {
            const optimalHistory = [
                { duration: 45, confidence: 0.98 },
                { duration: 50, confidence: 0.97 },
                { duration: 40, confidence: 0.99 }
            ];
            
            const strategies = performanceConfig.getOptimizationStrategies(optimalHistory);
            
            expect(strategies.avgTime).toBeLessThan(60);
            expect(strategies.avgConfidence).toBeGreaterThan(0.97);
            expect(strategies.strategies.some(s => s.type === 'optimization')).toBe(true);
        });

        test('should calculate correct averages', () => {
            const history = [
                { duration: 30, confidence: 0.95 },
                { duration: 60, confidence: 0.97 },
                { duration: 90, confidence: 0.93 }
            ];
            
            const strategies = performanceConfig.getOptimizationStrategies(history);
            
            expect(strategies.avgTime).toBe(60); // (30+60+90)/3
            expect(strategies.avgConfidence).toBeCloseTo(0.95, 2); // (0.95+0.97+0.93)/3
        });
    });

    describe('getRecommendation', () => {
        test('should return excellent recommendation', () => {
            const recommendation = performanceConfig.getRecommendation(25, 0.99);
            expect(recommendation).toContain('EXCELLENT');
        });

        test('should return good recommendation', () => {
            const recommendation = performanceConfig.getRecommendation(50, 0.96);
            expect(recommendation).toContain('GOOD');
        });

        test('should return acceptable recommendation', () => {
            const recommendation = performanceConfig.getRecommendation(120, 0.95);
            expect(recommendation).toContain('ACCEPTABLE');
        });

        test('should return needs improvement recommendation', () => {
            const recommendation = performanceConfig.getRecommendation(200, 0.90);
            expect(recommendation).toContain('NEEDS IMPROVEMENT');
        });

        test('should handle edge cases', () => {
            const recommendation1 = performanceConfig.getRecommendation(180, 0.95); // Exactly at threshold
            const recommendation2 = performanceConfig.getRecommendation(181, 0.95); // Just over threshold
            
            expect(recommendation1).toContain('ACCEPTABLE');
            expect(recommendation2).toContain('NEEDS IMPROVEMENT');
        });
    });

    describe('updateConfig', () => {
        test('should update configuration when auto-optimization enabled', () => {
            const performanceData = {
                processingTime: 150, // Too slow
                confidence: 0.97
            };
            
            performanceConfig.updateConfig(performanceData);
            const config = performanceConfig.getConfig();
            
            expect(config.audioProcessing.fastMode).toBe(true);
            expect(config.whisper.temperature).toBe(0.0);
            expect(config.network.maxRetries).toBe(1);
        });

        test('should optimize for accuracy when confidence is low', () => {
            const performanceData = {
                processingTime: 60,
                confidence: 0.90 // Too low
            };
            
            performanceConfig.updateConfig(performanceData);
            const config = performanceConfig.getConfig();
            
            expect(config.audioProcessing.fastMode).toBe(false);
            expect(config.whisper.temperature).toBe(0.1);
        });

        test('should not update when auto-optimization disabled', () => {
            // Disable auto-optimization by modifying the config directly
            const originalFastMode = performanceConfig.config.audioProcessing.fastMode;
            performanceConfig.config.monitoring.enableAutoOptimization = false;
            
            const performanceData = {
                processingTime: 200,
                confidence: 0.80
            };
            
            performanceConfig.updateConfig(performanceData);
            const newConfig = performanceConfig.getConfig();
            
            // Should remain unchanged since auto-optimization is disabled
            expect(newConfig.audioProcessing.fastMode).toBe(originalFastMode);
            
            // Reset for other tests
            performanceConfig.config.monitoring.enableAutoOptimization = true;
        });
    });

    describe('getConfig', () => {
        test('should return copy of configuration', () => {
            const config1 = performanceConfig.getConfig();
            const config2 = performanceConfig.getConfig();
            
            expect(config1).toEqual(config2);
            expect(config1).not.toBe(config2); // Different objects
            
            // Modifying one should not affect the other
            config1.whisper.temperature = 999;
            expect(config2.whisper.temperature).not.toBe(999);
        });
    });

    describe('resetToDefaults', () => {
        test('should reset to default configuration', () => {
            // Modify configuration
            const config = performanceConfig.getConfig();
            config.whisper.temperature = 0.5;
            config.audioProcessing.fastMode = false;
            
            performanceConfig.resetToDefaults();
            const resetConfig = performanceConfig.getConfig();
            
            expect(resetConfig.whisper.temperature).toBe(0.0);
            expect(resetConfig.audioProcessing.fastMode).toBe(true);
        });
    });

    describe('Edge Cases and Error Handling', () => {
        test('should handle null performance history', () => {
            const strategies = performanceConfig.getOptimizationStrategies(null);
            expect(strategies.message).toContain('No performance history available');
        });

        test('should handle invalid audio info', () => {
            const invalidAudioInfo = {
                duration: -1,
                size: -1000
            };
            
            const optimized = performanceConfig.getOptimizedConfig(invalidAudioInfo);
            expect(optimized).toBeDefined();
        });

        test('should handle extreme performance values', () => {
            const extremeHistory = [
                { duration: 0, confidence: 1.0 },
                { duration: 1000, confidence: 0.1 }
            ];
            
            const strategies = performanceConfig.getOptimizationStrategies(extremeHistory);
            expect(strategies.avgTime).toBe(500);
            expect(strategies.avgConfidence).toBe(0.55);
        });

        test('should maintain configuration consistency', () => {
            const config = performanceConfig.getConfig();
            
            // Verify all required sections exist
            expect(config.whisper).toBeDefined();
            expect(config.audioProcessing).toBeDefined();
            expect(config.network).toBeDefined();
            expect(config.caching).toBeDefined();
            expect(config.targets).toBeDefined();
            expect(config.monitoring).toBeDefined();
            
            // Verify critical values are reasonable
            expect(config.targets.maxTranscriptionTime).toBeGreaterThan(0);
            expect(config.targets.minConfidence).toBeGreaterThan(0);
            expect(config.targets.minConfidence).toBeLessThanOrEqual(1);
        });
    });

    describe('Performance Monitoring Integration', () => {
        test('should provide monitoring configuration', () => {
            const config = performanceConfig.getConfig();
            
            expect(config.monitoring.enableMetrics).toBe(true);
            expect(config.monitoring.logSlowRequests).toBe(true);
            expect(config.monitoring.slowRequestThreshold).toBeGreaterThan(0);
            expect(config.monitoring.enableAutoOptimization).toBe(true);
        });

        test('should support metric collection settings', () => {
            const config = performanceConfig.getConfig();
            
            expect(typeof config.monitoring.enableMetrics).toBe('boolean');
            expect(typeof config.monitoring.slowRequestThreshold).toBe('number');
        });
    });
});