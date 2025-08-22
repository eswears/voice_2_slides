/**
 * Test script for transcription service validation
 * Tests with provided audio file and validates accuracy requirements
 */

require('dotenv').config();

const path = require('path');
const fs = require('fs');
const TranscriptionService = require('../transcriptionService');
const AudioProcessor = require('../audioProcessor');

class TranscriptionTester {
    constructor() {
        this.transcriptionService = new TranscriptionService();
        this.audioProcessor = new AudioProcessor();
        
        // Test audio file path (now in local test_data directory)
        this.testAudioPath = path.resolve(__dirname, 
            '../test_data/agent_mode_in_action_AI_coding_with_vibe_and_spec-driven_flow_Pierce_Boggan_Harald_Kirschner.m4a'
        );
        
        this.results = {
            startTime: null,
            endTime: null,
            duration: null,
            success: false,
            transcription: null,
            confidence: null,
            errors: []
        };
    }

    /**
     * Run complete transcription test
     */
    async runTest() {
        console.log('='.repeat(60));
        console.log('VOICE-TO-SLIDE TRANSCRIPTION SERVICE TEST');
        console.log('='.repeat(60));
        
        this.results.startTime = new Date();
        
        try {
            // Step 1: Validate test environment
            await this.validateEnvironment();
            console.log('✅ Environment validation passed');
            
            // Step 2: Check test audio file
            await this.validateTestAudio();
            console.log('✅ Test audio file validation passed');
            
            // Step 3: Test audio preprocessing
            await this.testAudioPreprocessing();
            console.log('✅ Audio preprocessing test passed');
            
            // Step 4: Test transcription service
            await this.testTranscription();
            console.log('✅ Transcription test passed');
            
            // Step 5: Validate accuracy requirements
            await this.validateAccuracy();
            console.log('✅ Accuracy validation passed');
            
            this.results.success = true;
            
        } catch (error) {
            console.error('❌ Test failed:', error.message);
            this.results.errors.push(error.message);
        }
        
        this.results.endTime = new Date();
        this.results.duration = (this.results.endTime - this.results.startTime) / 1000;
        
        this.printResults();
        
        return this.results;
    }

    /**
     * Validate test environment setup
     */
    async validateEnvironment() {
        // Check OpenAI API key
        if (!process.env.OPENAI_API_KEY) {
            throw new Error('OPENAI_API_KEY environment variable not set');
        }
        
        // Check FFmpeg availability
        const ffmpegAvailable = await this.audioProcessor.validateFFmpeg();
        if (!ffmpegAvailable) {
            console.warn('⚠️  FFmpeg not available - audio preprocessing will be limited');
        }
        
        // Test OpenAI API connectivity
        const connectionTest = await this.transcriptionService.testConnection();
        if (!connectionTest.success) {
            throw new Error(`OpenAI API connection failed: ${connectionTest.error}`);
        }
    }

    /**
     * Validate the test audio file
     */
    async validateTestAudio() {
        console.log(`\nChecking test audio file: ${this.testAudioPath}`);
        
        if (!fs.existsSync(this.testAudioPath)) {
            throw new Error(`Test audio file not found: ${this.testAudioPath}`);
        }
        
        // Validate audio file properties
        const validation = await this.transcriptionService.validateAudioFile(this.testAudioPath);
        if (!validation.valid) {
            throw new Error(`Test audio file validation failed: ${validation.error}`);
        }
        
        console.log(`📁 File size: ${validation.size.toFixed(2)} MB`);
        console.log(`🎵 Format: ${validation.format}`);
        
        // Analyze audio properties
        const analysis = await this.audioProcessor.analyzeAudioFile(this.testAudioPath);
        if (analysis.error) {
            throw new Error(`Audio analysis failed: ${analysis.message}`);
        }
        
        console.log(`⏱️  Duration: ${analysis.currentInfo.duration.toFixed(1)}s`);
        console.log(`🔊 Sample rate: ${analysis.currentInfo.sampleRate}Hz`);
        console.log(`📻 Channels: ${analysis.currentInfo.channels}`);
        
        // Check if duration exceeds 3 minutes (requirement)
        if (analysis.currentInfo.duration > 180) {
            console.warn('⚠️  Audio duration exceeds 3-minute requirement');
        }
    }

    /**
     * Test audio preprocessing functionality
     */
    async testAudioPreprocessing() {
        console.log('\n🔄 Testing audio preprocessing...');
        
        const analysis = await this.audioProcessor.analyzeAudioFile(this.testAudioPath);
        
        if (analysis.requiresProcessing) {
            console.log('Audio requires preprocessing for optimal transcription');
            console.log(`Estimated processing time: ${analysis.estimatedProcessingTime}s`);
        } else {
            console.log('Audio already optimized for transcription');
        }
    }

    /**
     * Test the transcription service
     */
    async testTranscription() {
        console.log('\n🎤 Starting transcription test...');
        
        const startTime = Date.now();
        const fileId = 'test-' + Date.now();
        
        // Perform transcription
        const result = await this.transcriptionService.transcribeAudio(this.testAudioPath, fileId);
        
        const processingTime = (Date.now() - startTime) / 1000;
        console.log(`⏱️  Transcription completed in ${processingTime.toFixed(1)}s`);
        
        if (!result.success) {
            throw new Error(`Transcription failed: ${result.message}`);
        }
        
        this.results.transcription = result.transcription;
        this.results.confidence = result.confidence;
        
        console.log(`✨ Confidence score: ${(result.confidence * 100).toFixed(1)}%`);
        console.log(`📝 Word count: ${result.wordCount}`);
        console.log(`🎯 Processing time: ${result.processingTime.toFixed(1)}s`);
        
        // Show first 200 characters of transcription
        const preview = result.transcription.substring(0, 200);
        console.log(`📄 Transcription preview: "${preview}${result.transcription.length > 200 ? '...' : ''}"`);
    }

    /**
     * Validate accuracy requirements
     */
    async validateAccuracy() {
        console.log('\n✅ Validating accuracy requirements...');
        
        // Check confidence score meets >95% requirement
        if (this.results.confidence < 0.95) {
            throw new Error(`Confidence score ${(this.results.confidence * 100).toFixed(1)}% below 95% requirement`);
        }
        
        // Check transcription quality indicators
        const transcription = this.results.transcription;
        
        if (!transcription || transcription.length < 10) {
            throw new Error('Transcription too short or empty');
        }
        
        // Basic quality checks
        const wordCount = transcription.split(/\s+/).length;
        if (wordCount < 20) {
            console.warn('⚠️  Transcription seems very short - may indicate audio quality issues');
        }
        
        // Check for common transcription artifacts
        const artifactPattern = /\[.*?\]|\(.*?\)|\.{3,}|---/g;
        const artifacts = transcription.match(artifactPattern);
        if (artifacts && artifacts.length > 5) {
            console.warn('⚠️  Multiple transcription artifacts detected - audio quality may be poor');
        }
        
        console.log(`📊 Quality metrics:`);
        console.log(`   - Confidence: ${(this.results.confidence * 100).toFixed(1)}%`);
        console.log(`   - Word count: ${wordCount}`);
        console.log(`   - Character count: ${transcription.length}`);
        console.log(`   - Artifacts detected: ${artifacts ? artifacts.length : 0}`);
    }

    /**
     * Print test results summary
     */
    printResults() {
        console.log('\n' + '='.repeat(60));
        console.log('TEST RESULTS SUMMARY');
        console.log('='.repeat(60));
        
        console.log(`🕒 Start time: ${this.results.startTime.toISOString()}`);
        console.log(`🕒 End time: ${this.results.endTime.toISOString()}`);
        console.log(`⏱️  Total duration: ${this.results.duration.toFixed(1)}s`);
        console.log(`✅ Success: ${this.results.success ? 'PASSED' : 'FAILED'}`);
        
        if (this.results.transcription) {
            console.log(`🎯 Confidence: ${(this.results.confidence * 100).toFixed(1)}%`);
            console.log(`📝 Transcription length: ${this.results.transcription.length} characters`);
        }
        
        if (this.results.errors.length > 0) {
            console.log('\n❌ Errors:');
            this.results.errors.forEach((error, index) => {
                console.log(`   ${index + 1}. ${error}`);
            });
        }
        
        // Performance assessment
        console.log('\n📈 Performance Assessment:');
        if (this.results.duration <= 30) {
            console.log('   ⚡ Processing time: EXCELLENT (≤30s)');
        } else if (this.results.duration <= 60) {
            console.log('   ✅ Processing time: GOOD (≤60s)');
        } else if (this.results.duration <= 180) {
            console.log('   ⚠️  Processing time: ACCEPTABLE (≤3min)');
        } else {
            console.log('   ❌ Processing time: TOO SLOW (>3min)');
        }
        
        if (this.results.confidence >= 0.98) {
            console.log('   ⚡ Transcription accuracy: EXCELLENT (≥98%)');
        } else if (this.results.confidence >= 0.95) {
            console.log('   ✅ Transcription accuracy: MEETS REQUIREMENT (≥95%)');
        } else {
            console.log('   ❌ Transcription accuracy: BELOW REQUIREMENT (<95%)');
        }
        
        console.log('='.repeat(60));
    }
}

// Run test if this file is executed directly
if (require.main === module) {
    const tester = new TranscriptionTester();
    tester.runTest()
        .then(results => {
            process.exit(results.success ? 0 : 1);
        })
        .catch(error => {
            console.error('Test runner error:', error);
            process.exit(1);
        });
}

module.exports = TranscriptionTester;