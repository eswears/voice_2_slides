import { VoiceToSlideApiClient } from '@/utils/apiClient'

// Mock fetch globally
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

describe('VoiceToSlideApiClient', () => {
  let apiClient: VoiceToSlideApiClient

  beforeEach(() => {
    apiClient = new VoiceToSlideApiClient('http://localhost:3103')
    jest.clearAllMocks()
  })

  describe('uploadFile', () => {
    it('uploads file successfully', async () => {
      const mockResponse = {
        success: true,
        fileId: 'test-file-id',
        fileName: 'test.mp3',
        duration: 120,
        fileSize: 1024,
        uploadUrl: '/temp/test-file-id.mp3'
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response)

      const file = new File(['test'], 'test.mp3', { type: 'audio/mp3' })
      const result = await apiClient.uploadFile(file)

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/upload', {
        method: 'POST',
        body: expect.any(FormData),
      })
      expect(result).toEqual(mockResponse)
    })

    it('throws error when upload fails', async () => {
      const errorResponse = {
        success: false,
        error: 'FILE_TOO_LARGE',
        message: 'File size exceeds limit'
      }

      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => errorResponse,
      } as Response)

      const file = new File(['test'], 'test.mp3', { type: 'audio/mp3' })
      
      await expect(apiClient.uploadFile(file)).rejects.toThrow('File size exceeds limit')
    })

    it('throws generic error when no error message provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      } as Response)

      const file = new File(['test'], 'test.mp3', { type: 'audio/mp3' })
      
      await expect(apiClient.uploadFile(file)).rejects.toThrow('Upload failed')
    })
  })

  describe('getStatus', () => {
    it('gets processing status successfully', async () => {
      const mockStatus = {
        fileId: 'test-file-id',
        status: 'transcribing' as const,
        progress: 50,
        currentStep: 'Converting speech to text...',
        estimatedTimeRemaining: 60
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockStatus,
      } as Response)

      const result = await apiClient.getStatus('test-file-id')

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/status/test-file-id')
      expect(result).toEqual(mockStatus)
    })

    it('throws error when status request fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
      } as Response)

      await expect(apiClient.getStatus('test-file-id')).rejects.toThrow('Failed to get processing status')
    })
  })

  describe('getPresentation', () => {
    it('gets presentation successfully', async () => {
      const mockPresentation = {
        title: 'Test Presentation',
        slides: [
          {
            slideNumber: 1,
            title: 'Introduction',
            content: ['Welcome'],
            speakerNotes: 'Start here'
          }
        ],
        totalSlides: 1,
        generatedAt: '2024-01-01T00:00:00Z'
      }

      const mockResponse = {
        success: true,
        presentation: mockPresentation
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response)

      const result = await apiClient.getPresentation('test-file-id')

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/presentation/test-file-id')
      expect(result).toEqual(mockPresentation)
    })

    it('throws error when presentation request fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
      } as Response)

      await expect(apiClient.getPresentation('test-file-id')).rejects.toThrow('Failed to get presentation')
    })
  })

  describe('exportHtml', () => {
    it('exports HTML successfully', async () => {
      const mockHtml = '<html><body>Test Presentation</body></html>'
      const mockResponse = {
        success: true,
        exportUrl: '/exports/test-file-id.html',
        presentationHtml: mockHtml
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response)

      const result = await apiClient.exportHtml('test-file-id')

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/export/test-file-id/html')
      expect(result).toBe(mockHtml)
    })

    it('throws error when HTML export fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
      } as Response)

      await expect(apiClient.exportHtml('test-file-id')).rejects.toThrow('Failed to export HTML')
    })
  })

  describe('exportPdf', () => {
    it('exports PDF successfully', async () => {
      const mockBlob = new Blob(['pdf content'], { type: 'application/pdf' })

      mockFetch.mockResolvedValueOnce({
        ok: true,
        blob: async () => mockBlob,
      } as Response)

      const result = await apiClient.exportPdf('test-file-id')

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/export/test-file-id/pdf', {
        method: 'POST',
      })
      expect(result).toBe(mockBlob)
    })

    it('throws error when PDF export fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
      } as Response)

      await expect(apiClient.exportPdf('test-file-id')).rejects.toThrow('Failed to export PDF')
    })
  })

  describe('processAudioToSlides', () => {
    it('processes audio to slides successfully', async () => {
      const mockTranscriptionResponse = {
        success: true,
        fileId: 'test-file-id',
        transcription: 'Test transcription',
        confidence: 0.95,
        duration: 120,
        wordCount: 25
      }

      const mockSlideResponse = {
        success: true,
        fileId: 'test-file-id',
        presentation: {
          title: 'Generated Presentation',
          slides: [
            {
              slideNumber: 1,
              title: 'Introduction',
              content: ['Welcome to the presentation'],
              speakerNotes: 'Start with energy'
            }
          ],
          totalSlides: 1,
          generatedAt: '2024-01-01T00:00:00Z'
        }
      }

      // Mock transcription call
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTranscriptionResponse,
      } as Response)

      // Mock slide generation call
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSlideResponse,
      } as Response)

      const mockOnProgress = jest.fn()
      const result = await apiClient.processAudioToSlides(
        'test-file-id',
        '/temp/test-file-id.mp3',
        mockOnProgress
      )

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          fileId: 'test-file-id', 
          audioPath: '/temp/test-file-id.mp3' 
        }),
      })

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:3103/api/generate-slides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          fileId: 'test-file-id',
          transcription: 'Test transcription',
          slideCount: 5
        }),
      })

      expect(mockOnProgress).toHaveBeenCalledWith({
        fileId: 'test-file-id',
        status: 'transcribing',
        progress: 25,
        currentStep: 'Transcribing audio...',
        estimatedTimeRemaining: 90
      })

      expect(mockOnProgress).toHaveBeenCalledWith({
        fileId: 'test-file-id',
        status: 'generating',
        progress: 75,
        currentStep: 'Generating slides...',
        estimatedTimeRemaining: 60
      })

      expect(mockOnProgress).toHaveBeenCalledWith({
        fileId: 'test-file-id',
        status: 'completed',
        progress: 100,
        currentStep: 'Presentation ready!',
        estimatedTimeRemaining: 0
      })

      expect(result).toEqual(mockSlideResponse.presentation)
    })

    it('handles transcription failure', async () => {
      const errorResponse = {
        success: false,
        error: 'TRANSCRIPTION_FAILED',
        message: 'Transcription service unavailable'
      }

      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => errorResponse,
      } as Response)

      const mockOnProgress = jest.fn()

      await expect(
        apiClient.processAudioToSlides('test-file-id', '/temp/test.mp3', mockOnProgress)
      ).rejects.toThrow('Transcription service unavailable')

      expect(mockOnProgress).toHaveBeenCalledWith({
        fileId: 'test-file-id',
        status: 'error',
        progress: 0,
        currentStep: 'Processing failed',
        estimatedTimeRemaining: 0,
        error: {
          success: false,
          error: 'PROCESSING_FAILED',
          message: 'Transcription service unavailable',
          retryable: true
        }
      })
    })

    it('handles slide generation failure', async () => {
      const mockTranscriptionResponse = {
        success: true,
        transcription: 'Test transcription'
      }

      const errorResponse = {
        success: false,
        error: 'GENERATION_FAILED',
        message: 'AI service temporarily unavailable'
      }

      // Mock successful transcription
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTranscriptionResponse,
      } as Response)

      // Mock failed slide generation
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => errorResponse,
      } as Response)

      const mockOnProgress = jest.fn()

      await expect(
        apiClient.processAudioToSlides('test-file-id', '/temp/test.mp3', mockOnProgress)
      ).rejects.toThrow('AI service temporarily unavailable')
    })

    it('works without progress callback', async () => {
      const mockTranscriptionResponse = {
        success: true,
        transcription: 'Test transcription'
      }

      const mockSlideResponse = {
        success: true,
        presentation: {
          title: 'Test',
          slides: [],
          totalSlides: 0,
          generatedAt: '2024-01-01T00:00:00Z'
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTranscriptionResponse,
      } as Response)

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSlideResponse,
      } as Response)

      // Should not throw when no progress callback provided
      const result = await apiClient.processAudioToSlides('test-file-id', '/temp/test.mp3')
      expect(result).toEqual(mockSlideResponse.presentation)
    })
  })

  describe('constructor', () => {
    it('uses provided base URL', () => {
      const client = new VoiceToSlideApiClient('https://api.example.com')
      expect(client).toBeInstanceOf(VoiceToSlideApiClient)
    })

    it('uses empty base URL by default', () => {
      const client = new VoiceToSlideApiClient()
      expect(client).toBeInstanceOf(VoiceToSlideApiClient)
    })
  })
})