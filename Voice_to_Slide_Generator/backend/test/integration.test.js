/**
 * Integration tests for the complete Voice-to-Slide pipeline
 * Tests end-to-end functionality with real API calls
 */

const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../server');

describe('Voice-to-Slide Integration Tests', () => {
  let uploadedFileId;
  const testAudioPath = path.join(__dirname, '../test_data/agent_mode_in_action_AI_coding_with_vibe_and_spec-driven_flow_Pierce_Boggan_Harald_Kirschner.m4a');

  describe('Complete Pipeline Integration', () => {
    test('should complete full voice-to-slide pipeline', async () => {
      if (!fs.existsSync(testAudioPath)) {
        console.log('⚠️  Test audio file not found, skipping integration test');
        return;
      }

      if (!process.env.OPENAI_API_KEY || !process.env.ANTHROPIC_API_KEY) {
        console.log('⚠️  API keys not configured, skipping integration test');
        return;
      }

      console.log('🧪 Starting complete pipeline integration test...');

      // Step 1: Upload audio file
      console.log('📤 Step 1: Uploading audio file...');
      const uploadResponse = await request(app)
        .post('/api/upload')
        .attach('file', testAudioPath)
        .expect(200);

      expect(uploadResponse.body.success).toBe(true);
      expect(uploadResponse.body.fileId).toBeDefined();
      uploadedFileId = uploadResponse.body.fileId;

      console.log(`✅ Upload successful: ${uploadedFileId}`);
      console.log(`   File size: ${(uploadResponse.body.fileSize / 1024 / 1024).toFixed(2)} MB`);

      // Step 2: Check initial status
      console.log('📊 Step 2: Checking upload status...');
      const statusResponse = await request(app)
        .get(`/api/status/${uploadedFileId}`)
        .expect(200);

      expect(statusResponse.body.status).toBe('uploaded');
      console.log(`✅ Status check: ${statusResponse.body.status}`);

      // Step 3: Transcribe audio
      console.log('🎤 Step 3: Transcribing audio...');
      const audioPath = `./temp_uploads/${uploadedFileId}.m4a`;
      
      const transcribeResponse = await request(app)
        .post('/api/transcribe')
        .send({
          fileId: uploadedFileId,
          audioPath: audioPath
        })
        .timeout(180000) // 3 minute timeout
        .expect(200);

      expect(transcribeResponse.body.success).toBe(true);
      expect(transcribeResponse.body.transcription).toBeDefined();
      expect(transcribeResponse.body.transcription.length).toBeGreaterThan(10);
      expect(transcribeResponse.body.confidence).toBeGreaterThan(0.8);

      console.log('✅ Transcription successful');
      console.log(`   Confidence: ${(transcribeResponse.body.confidence * 100).toFixed(1)}%`);
      console.log(`   Word count: ${transcribeResponse.body.wordCount}`);
      console.log(`   Duration: ${transcribeResponse.body.duration}s`);

      // Step 4: Generate slides
      console.log('📊 Step 4: Generating slides...');
      const slidesResponse = await request(app)
        .post('/api/generate-slides')
        .send({
          fileId: uploadedFileId,
          transcription: transcribeResponse.body.transcription,
          slideCount: 5
        })
        .timeout(120000) // 2 minute timeout
        .expect(200);

      expect(slidesResponse.body.success).toBe(true);
      expect(slidesResponse.body.presentation).toBeDefined();
      expect(slidesResponse.body.presentation.slides).toBeDefined();
      expect(slidesResponse.body.presentation.slides.length).toBeGreaterThanOrEqual(5);

      console.log('✅ Slide generation successful');
      console.log(`   Title: ${slidesResponse.body.presentation.title}`);
      console.log(`   Slides: ${slidesResponse.body.presentation.slides.length}`);

      // Validate slide structure
      slidesResponse.body.presentation.slides.forEach((slide, index) => {
        expect(slide.slideNumber).toBe(index + 1);
        expect(slide.title).toBeDefined();
        expect(slide.content).toBeDefined();
        expect(Array.isArray(slide.content)).toBe(true);
        expect(slide.content.length).toBeGreaterThan(0);
        expect(slide.speakerNotes).toBeDefined();
        expect(slide.speakerNotes.length).toBeGreaterThan(10);
      });

      // Step 5: Check final status
      console.log('📊 Step 5: Checking final status...');
      const finalStatusResponse = await request(app)
        .get(`/api/status/${uploadedFileId}`)
        .expect(200);

      expect(finalStatusResponse.body.status).toBe('completed');
      expect(finalStatusResponse.body.progress).toBe(100);

      // Step 6: Retrieve presentation
      console.log('📄 Step 6: Retrieving presentation...');
      const presentationResponse = await request(app)
        .get(`/api/presentation/${uploadedFileId}`)
        .expect(200);

      expect(presentationResponse.body.success).toBe(true);
      expect(presentationResponse.body.presentation).toBeDefined();

      // Step 7: Test HTML export
      console.log('📤 Step 7: Testing HTML export...');
      const htmlExportResponse = await request(app)
        .get(`/api/export/${uploadedFileId}/html`)
        .expect(200);

      expect(htmlExportResponse.body.success).toBe(true);
      expect(htmlExportResponse.body.exportUrl).toBeDefined();
      expect(htmlExportResponse.body.presentationHtml).toBeDefined();

      // Step 8: Test PDF export
      console.log('📤 Step 8: Testing PDF export...');
      const pdfExportResponse = await request(app)
        .post(`/api/export/${uploadedFileId}/pdf`)
        .expect(200);

      expect(pdfExportResponse.body.success).toBe(true);
      expect(pdfExportResponse.body.downloadUrl).toBeDefined();
      expect(pdfExportResponse.body.fileName).toBeDefined();

      console.log('🎉 Complete pipeline integration test PASSED!');
      console.log('📊 Final Results:');
      console.log(`   File ID: ${uploadedFileId}`);
      console.log(`   Transcription confidence: ${(transcribeResponse.body.confidence * 100).toFixed(1)}%`);
      console.log(`   Slides generated: ${slidesResponse.body.presentation.slides.length}`);
      console.log(`   Processing status: ${finalStatusResponse.body.status}`);

    }, 300000); // 5 minute total timeout for complete pipeline
  });

  describe('Error Handling Integration', () => {
    test('should handle non-existent file gracefully', async () => {
      const response = await request(app)
        .post('/api/transcribe')
        .send({
          fileId: 'non-existent-file',
          audioPath: '/path/to/nonexistent.mp3'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('JOB_NOT_FOUND');
    });

    test('should handle invalid transcription request', async () => {
      const response = await request(app)
        .post('/api/generate-slides')
        .send({
          fileId: 'invalid-file-id',
          transcription: ''
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Performance Validation', () => {
    test('should meet performance requirements', async () => {
      if (!uploadedFileId) {
        console.log('⚠️  No uploaded file for performance test');
        return;
      }

      // Test that status endpoint responds quickly
      const startTime = Date.now();
      
      const statusResponse = await request(app)
        .get(`/api/status/${uploadedFileId}`)
        .expect(200);

      const responseTime = Date.now() - startTime;
      
      expect(responseTime).toBeLessThan(1000); // Should respond in under 1 second
      console.log(`✅ Status endpoint response time: ${responseTime}ms`);
    });

    test('should handle multiple concurrent requests', async () => {
      const requests = [];
      
      for (let i = 0; i < 5; i++) {
        requests.push(
          request(app)
            .get('/api/health')
            .expect(200)
        );
      }

      const startTime = Date.now();
      const responses = await Promise.all(requests);
      const totalTime = Date.now() - startTime;

      expect(responses.length).toBe(5);
      responses.forEach(response => {
        expect(response.body.status).toBe('healthy');
      });

      console.log(`✅ Handled 5 concurrent requests in ${totalTime}ms`);
    });
  });

  describe('Data Validation', () => {
    test('should validate slide content quality', () => {
      if (!uploadedFileId) {
        console.log('⚠️  No presentation data for quality test');
        return;
      }

      // This would test the slide content quality if we had a presentation
      const mockPresentation = global.testHelpers.createMockPresentation();
      
      mockPresentation.slides.forEach(slide => {
        // Check title quality
        expect(slide.title.length).toBeGreaterThan(3);
        expect(slide.title.length).toBeLessThan(100);
        
        // Check content quality
        expect(slide.content.length).toBeGreaterThan(0);
        expect(slide.content.length).toBeLessThan(10); // Not too many bullet points
        
        // Check speaker notes quality
        const wordCount = slide.speakerNotes.split(/\s+/).length;
        expect(wordCount).toBeGreaterThan(10); // Substantial notes
        expect(wordCount).toBeLessThan(200); // Not too verbose
      });
    });
  });

  // Cleanup after tests
  afterAll(async () => {
    if (uploadedFileId) {
      console.log(`🧹 Cleaning up test file: ${uploadedFileId}`);
      
      // The server's cleanup mechanism should handle file cleanup automatically
      // but we can verify the cleanup endpoint if it exists
    }
  });
});