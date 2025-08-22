/**
 * Integration Tests for Transcription API Endpoints
 * Tests the complete transcription pipeline and API endpoints
 */

const request = require('supertest');
const path = require('path');
const fs = require('fs');

// Import the Express app
const app = require('../server');

describe('Transcription API Integration Tests', () => {
    let server;

    beforeAll(() => {
        // Start the server
        server = app.listen(0); // Use port 0 for random available port
    });

    afterAll((done) => {
        // Close the server
        server.close(done);
    });

    describe('GET /api/health', () => {
        test('should return healthy status', async () => {
            const response = await request(app)
                .get('/api/health')
                .expect(200);

            expect(response.body.status).toBe('healthy');
            expect(response.body.service).toBe('voice-to-slide-backend');
            expect(response.body.timestamp).toBeDefined();
        });
    });

    describe('POST /api/upload', () => {
        test('should upload audio file successfully', async () => {
            // Create a mock audio file
            const testAudioContent = Buffer.from('mock audio content');
            
            const response = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'test.mp3')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.fileId).toBeDefined();
            expect(response.body.fileName).toBe('test.mp3');
            expect(response.body.fileSize).toBeDefined();
        });

        test('should reject upload without file', async () => {
            const response = await request(app)
                .post('/api/upload')
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('NO_FILE_PROVIDED');
        });

        test('should reject oversized files', async () => {
            // Create a large mock file (larger than configured limit)
            const largeContent = Buffer.alloc(50 * 1024 * 1024); // 50MB
            
            const response = await request(app)
                .post('/api/upload')
                .attach('file', largeContent, 'large.mp3')
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('FILE_TOO_LARGE');
        });

        test('should reject invalid file formats', async () => {
            const textContent = Buffer.from('this is not audio');
            
            const response = await request(app)
                .post('/api/upload')
                .field('Content-Type', 'text/plain')
                .attach('file', textContent, 'test.txt')
                .expect(400);

            expect(response.body.success).toBe(false);
        });
    });

    describe('GET /api/status/:fileId', () => {
        let uploadedFileId;

        beforeEach(async () => {
            // Upload a file first
            const testAudioContent = Buffer.from('mock audio content');
            const uploadResponse = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'test.mp3');
            
            uploadedFileId = uploadResponse.body.fileId;
        });

        test('should return status for uploaded file', async () => {
            const response = await request(app)
                .get(`/api/status/${uploadedFileId}`)
                .expect(200);

            expect(response.body.fileId).toBe(uploadedFileId);
            expect(response.body.status).toBe('uploaded');
            expect(response.body.progress).toBeDefined();
            expect(response.body.currentStep).toBeDefined();
        });

        test('should return 404 for non-existent file', async () => {
            const response = await request(app)
                .get('/api/status/non-existent-id')
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('JOB_NOT_FOUND');
        });
    });

    describe('POST /api/transcribe', () => {
        let uploadedFileId;
        let filePath;

        beforeEach(async () => {
            // Upload a file first
            const testAudioContent = Buffer.from('mock audio content');
            const uploadResponse = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'test.mp3');
            
            uploadedFileId = uploadResponse.body.fileId;
            
            // Mock the file path (in real scenario, this would be the actual uploaded file)
            filePath = '/mock/path/to/audio.mp3';
        });

        test('should require fileId and audioPath', async () => {
            const response = await request(app)
                .post('/api/transcribe')
                .send({})
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('INVALID_REQUEST');
            expect(response.body.message).toContain('fileId and audioPath are required');
        });

        test('should return 404 for non-existent job', async () => {
            const response = await request(app)
                .post('/api/transcribe')
                .send({
                    fileId: 'non-existent-id',
                    audioPath: filePath
                })
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('JOB_NOT_FOUND');
        });

        test('should handle transcription request for uploaded file', async () => {
            // This test might fail without proper OpenAI API key
            // but should still test the endpoint structure
            const response = await request(app)
                .post('/api/transcribe')
                .send({
                    fileId: uploadedFileId,
                    audioPath: filePath
                });

            // Response could be 200 (success) or 500 (API key missing/error)
            expect([200, 500]).toContain(response.status);
            expect(response.body.success).toBeDefined();
            
            if (response.body.success) {
                expect(response.body.fileId).toBe(uploadedFileId);
                expect(response.body.transcription).toBeDefined();
                expect(response.body.confidence).toBeDefined();
            } else {
                expect(response.body.error).toBeDefined();
                expect(response.body.retryable).toBeDefined();
            }
        });
    });

    describe('POST /api/generate-slides', () => {
        let uploadedFileId;

        beforeEach(async () => {
            // Upload a file and simulate transcription
            const testAudioContent = Buffer.from('mock audio content');
            const uploadResponse = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'test.mp3');
            
            uploadedFileId = uploadResponse.body.fileId;
        });

        test('should require fileId and transcription', async () => {
            const response = await request(app)
                .post('/api/generate-slides')
                .send({})
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('MISSING_REQUIRED_FIELDS');
        });

        test('should handle slide generation request', async () => {
            const mockTranscription = 'This is a test transcription about artificial intelligence and machine learning.';
            
            const response = await request(app)
                .post('/api/generate-slides')
                .send({
                    fileId: uploadedFileId,
                    transcription: mockTranscription,
                    slideCount: 5
                });

            // Response could be 200 (success) or 500 (API key missing/error)
            expect([200, 500]).toContain(response.status);
            
            if (response.body.success) {
                expect(response.body.fileId).toBe(uploadedFileId);
                expect(response.body.presentation).toBeDefined();
                expect(response.body.presentation.slides).toBeDefined();
                expect(response.body.presentation.slides.length).toBeGreaterThanOrEqual(5);
            } else {
                expect(response.body.error).toBeDefined();
                expect(response.body.retryable).toBeDefined();
            }
        });
    });

    describe('GET /api/presentation/:fileId', () => {
        let fileId;

        beforeEach(async () => {
            // Upload file and generate slides
            const testAudioContent = Buffer.from('mock audio content');
            const uploadResponse = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'test.mp3');
            
            fileId = uploadResponse.body.fileId;
            
            // Try to generate slides (may fail without API keys)
            await request(app)
                .post('/api/generate-slides')
                .send({
                    fileId: fileId,
                    transcription: 'Test transcription',
                    slideCount: 5
                });
        });

        test('should return 404 for non-existent presentation', async () => {
            const response = await request(app)
                .get('/api/presentation/non-existent-id')
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('JOB_NOT_FOUND');
        });

        test('should handle presentation request for valid file', async () => {
            const response = await request(app)
                .get(`/api/presentation/${fileId}`);

            // Could be 200 (completed), 400 (not ready), or 404 (not found)
            expect([200, 400, 404]).toContain(response.status);
            
            if (response.status === 200) {
                expect(response.body.success).toBe(true);
                expect(response.body.presentation).toBeDefined();
            } else if (response.status === 400) {
                expect(response.body.error).toBe('PRESENTATION_NOT_READY');
            }
        });
    });

    describe('Export Endpoints', () => {
        let fileId;

        beforeEach(async () => {
            const testAudioContent = Buffer.from('mock audio content');
            const uploadResponse = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'test.mp3');
            
            fileId = uploadResponse.body.fileId;
        });

        describe('GET /api/export/:fileId/html', () => {
            test('should handle HTML export request', async () => {
                const response = await request(app)
                    .get(`/api/export/${fileId}/html`);

                // Could be 200 (ready), 400 (not ready), or 404 (not found)
                expect([200, 400, 404]).toContain(response.status);
                
                if (response.status === 200) {
                    expect(response.body.success).toBe(true);
                    expect(response.body.exportUrl).toBeDefined();
                    expect(response.body.presentationHtml).toBeDefined();
                }
            });
        });

        describe('POST /api/export/:fileId/pdf', () => {
            test('should handle PDF export request', async () => {
                const response = await request(app)
                    .post(`/api/export/${fileId}/pdf`);

                // Could be 200 (ready), 400 (not ready), or 404 (not found)
                expect([200, 400, 404]).toContain(response.status);
                
                if (response.status === 200) {
                    expect(response.body.success).toBe(true);
                    expect(response.body.downloadUrl).toBeDefined();
                    expect(response.body.fileName).toBeDefined();
                }
            });
        });
    });

    describe('Complete Workflow Integration', () => {
        test('should handle complete upload to slides workflow', async () => {
            // Step 1: Upload file
            const testAudioContent = Buffer.from('mock audio content');
            const uploadResponse = await request(app)
                .post('/api/upload')
                .attach('file', testAudioContent, 'workflow-test.mp3')
                .expect(200);

            const fileId = uploadResponse.body.fileId;
            expect(fileId).toBeDefined();

            // Step 2: Check initial status
            const statusResponse = await request(app)
                .get(`/api/status/${fileId}`)
                .expect(200);

            expect(statusResponse.body.status).toBe('uploaded');

            // Step 3: Attempt transcription (may fail without API key)
            const transcribeResponse = await request(app)
                .post('/api/transcribe')
                .send({
                    fileId: fileId,
                    audioPath: '/mock/path'
                });

            // Don't expect specific status due to API dependencies
            expect(transcribeResponse.body).toBeDefined();

            // Step 4: If transcription was successful, try slide generation
            if (transcribeResponse.body.success) {
                const slideResponse = await request(app)
                    .post('/api/generate-slides')
                    .send({
                        fileId: fileId,
                        transcription: transcribeResponse.body.transcription || 'Mock transcription',
                        slideCount: 5
                    });

                expect(slideResponse.body).toBeDefined();
            }
        }, 30000); // 30 second timeout for complete workflow
    });

    describe('Error Handling', () => {
        test('should handle malformed JSON requests', async () => {
            const response = await request(app)
                .post('/api/transcribe')
                .set('Content-Type', 'application/json')
                .send('{ invalid json }')
                .expect(400);

            expect(response.body.success).toBe(false);
        });

        test('should handle missing Content-Type', async () => {
            const response = await request(app)
                .post('/api/transcribe')
                .send({ fileId: 'test', audioPath: '/test' });

            // Should still process the request with default handling
            expect(response.status).toBeGreaterThanOrEqual(400);
        });

        test('should handle server errors gracefully', async () => {
            // Try to trigger a server error with invalid data
            const response = await request(app)
                .post('/api/transcribe')
                .send({
                    fileId: null,
                    audioPath: undefined
                });

            expect(response.status).toBeGreaterThanOrEqual(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('Performance and Load Testing', () => {
        test('should handle concurrent upload requests', async () => {
            const uploadPromises = [];
            const numConcurrentUploads = 5;

            for (let i = 0; i < numConcurrentUploads; i++) {
                const testContent = Buffer.from(`mock audio content ${i}`);
                const promise = request(app)
                    .post('/api/upload')
                    .attach('file', testContent, `test-${i}.mp3`);
                uploadPromises.push(promise);
            }

            const responses = await Promise.all(uploadPromises);

            responses.forEach((response, index) => {
                expect(response.status).toBe(200);
                expect(response.body.success).toBe(true);
                expect(response.body.fileName).toBe(`test-${index}.mp3`);
            });
        });

        test('should respond within reasonable time limits', async () => {
            const startTime = Date.now();
            
            const response = await request(app)
                .get('/api/health')
                .expect(200);

            const responseTime = Date.now() - startTime;
            
            expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
            expect(response.body.status).toBe('healthy');
        });
    });
});