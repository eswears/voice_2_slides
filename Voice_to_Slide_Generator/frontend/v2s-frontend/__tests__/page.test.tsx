import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Home from '@/app/page'

// Mock the API client
jest.mock('@/utils/apiClient', () => ({
  apiClient: {
    uploadFile: jest.fn(),
    processAudioToSlides: jest.fn(),
    exportHtml: jest.fn(),
    exportPdf: jest.fn(),
  }
}))

// Import the mocked api client 
import { apiClient } from '@/utils/apiClient'
const mockApiClient = apiClient as jest.Mocked<typeof apiClient>

// Mock the export utilities
jest.mock('@/utils/exportUtils', () => ({
  exportToHTML: jest.fn(),
  exportToPDF: jest.fn(),
}))

// Get the mocked functions
import { exportToHTML, exportToPDF } from '@/utils/exportUtils'
const mockExportToHTML = exportToHTML as jest.MockedFunction<typeof exportToHTML>
const mockExportToPDF = exportToPDF as jest.MockedFunction<typeof exportToPDF>

describe('Home Page Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders the main application interface', () => {
    render(<Home />)
    
    expect(screen.getByText('Voice-to-Slide Generator')).toBeInTheDocument()
    expect(screen.getByText('Transform your voice into professional presentations in minutes')).toBeInTheDocument()
    expect(screen.getByText('Voice Recording')).toBeInTheDocument()
  })

  it('shows audio recorder initially', () => {
    render(<Home />)
    
    expect(screen.getByText('Record up to 3 minutes or upload an audio file')).toBeInTheDocument()
    expect(screen.getByText('Upload Audio File')).toBeInTheDocument()
  })

  it('processes audio file upload successfully', async () => {
    const user = userEvent.setup()
    
    const mockUploadResponse = {
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      duration: 120,
      fileSize: 1024,
      uploadUrl: '/temp/test-file-id.mp3'
    }
    
    const mockPresentation = {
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

    mockApiClient.uploadFile.mockResolvedValue(mockUploadResponse)
    mockApiClient.processAudioToSlides.mockImplementation(async (fileId, filePath, onProgress) => {
      // Simulate progress updates
      if (onProgress) {
        onProgress({
          fileId,
          status: 'transcribing',
          progress: 25,
          currentStep: 'Transcribing...',
          estimatedTimeRemaining: 90
        })
        
        onProgress({
          fileId,
          status: 'generating',
          progress: 75,
          currentStep: 'Generating...',
          estimatedTimeRemaining: 30
        })
        
        onProgress({
          fileId,
          status: 'completed',
          progress: 100,
          currentStep: 'Complete!',
          estimatedTimeRemaining: 0
        })
      }
      return mockPresentation
    })

    render(<Home />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    // Should show progress indicator
    await waitFor(() => {
      expect(screen.getByText('Processing Your Audio')).toBeInTheDocument()
    })
    
    // Should eventually show slides
    await waitFor(() => {
      expect(screen.getByText('Presentation Preview')).toBeInTheDocument()
      expect(screen.getByText('Introduction')).toBeInTheDocument()
    }, { timeout: 3000 })
    
    expect(mockApiClient.uploadFile).toHaveBeenCalledWith(file)
    expect(mockApiClient.processAudioToSlides).toHaveBeenCalledWith(
      'test-file-id',
      '/temp/test-file-id.mp3',
      expect.any(Function)
    )
  })

  it('displays error when upload fails', async () => {
    const user = userEvent.setup()
    
    mockApiClient.uploadFile.mockRejectedValue(new Error('Upload failed'))
    
    render(<Home />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    await waitFor(() => {
      expect(screen.getByText('Error')).toBeInTheDocument()
      expect(screen.getByText('Upload failed')).toBeInTheDocument()
    })
  })

  it('allows retry after error', async () => {
    const user = userEvent.setup()
    
    mockApiClient.uploadFile.mockRejectedValue(new Error('Network error'))
    
    render(<Home />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument()
    })
    
    const retryButton = screen.getByText('Try Again')
    await user.click(retryButton)
    
    // Should return to initial state
    expect(screen.getByText('Record up to 3 minutes or upload an audio file')).toBeInTheDocument()
    expect(screen.queryByText('Network error')).not.toBeInTheDocument()
  })

  it('shows progress updates during processing', async () => {
    const user = userEvent.setup()
    
    const mockUploadResponse = {
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      uploadUrl: '/temp/test-file-id.mp3'
    }

    mockApiClient.uploadFile.mockResolvedValue(mockUploadResponse)
    mockApiClient.processAudioToSlides.mockImplementation(async (fileId, filePath, onProgress) => {
      if (onProgress) {
        // Simulate transcribing
        onProgress({
          fileId,
          status: 'transcribing',
          progress: 25,
          currentStep: 'Converting speech to text...',
          estimatedTimeRemaining: 90
        })
        
        await new Promise(resolve => setTimeout(resolve, 100))
        
        // Simulate generating
        onProgress({
          fileId,
          status: 'generating',
          progress: 75,
          currentStep: 'Generating slides...',
          estimatedTimeRemaining: 30
        })
      }
      
      return {
        title: 'Test',
        slides: [],
        totalSlides: 0,
        generatedAt: '2024-01-01T00:00:00Z'
      }
    })

    render(<Home />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    // Should show transcribing progress
    await waitFor(() => {
      expect(screen.getByText('Converting speech to text...')).toBeInTheDocument()
    })
    
    // Should show generating progress
    await waitFor(() => {
      expect(screen.getByText('Generating slides...')).toBeInTheDocument()
    })
  })

  it('exports HTML when export button clicked', async () => {
    const user = userEvent.setup()
    
    const mockSlides = [
      {
        slideNumber: 1,
        title: 'Test Slide',
        content: ['Test content'],
        speakerNotes: 'Test notes'
      }
    ]

    // Set up completed state
    mockApiClient.uploadFile.mockResolvedValue({
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      uploadUrl: '/temp/test.mp3'
    })
    
    mockApiClient.processAudioToSlides.mockResolvedValue({
      title: 'Test Presentation',
      slides: mockSlides,
      totalSlides: 1,
      generatedAt: '2024-01-01T00:00:00Z'
    })
    
    render(<Home />)
    
    // Upload file to get to completed state
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    await user.upload(input, file)
    
    // Wait for completion
    await waitFor(() => {
      expect(screen.getByText('Export HTML')).toBeInTheDocument()
    })
    
    // Click export
    const exportButton = screen.getByText('Export HTML')
    await user.click(exportButton)
    
    // Should directly call frontend export
    await waitFor(() => {
      expect(mockExportToHTML).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            title: 'Test Slide',
            content: ['Test content']
          })
        ]),
        'Presentation'
      )
    })
  })

  it('exports PDF when export button clicked', async () => {
    const user = userEvent.setup()
    
    const mockSlides = [
      {
        slideNumber: 1,
        title: 'Test Slide',
        content: ['Test content'],
        speakerNotes: 'Test notes'
      }
    ]

    // Set up completed state
    mockApiClient.uploadFile.mockResolvedValue({
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      uploadUrl: '/temp/test.mp3'
    })
    
    mockApiClient.processAudioToSlides.mockResolvedValue({
      title: 'Test Presentation',
      slides: mockSlides,
      totalSlides: 1,
      generatedAt: '2024-01-01T00:00:00Z'
    })

    render(<Home />)
    
    // Upload file to get to completed state
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    await user.upload(input, file)
    
    // Wait for completion
    await waitFor(() => {
      expect(screen.getByText('Export PDF')).toBeInTheDocument()
    })
    
    // Click export
    const exportButton = screen.getByText('Export PDF')
    await user.click(exportButton)
    
    // Should directly call frontend export
    await waitFor(() => {
      expect(mockExportToPDF).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            title: 'Test Slide',
            content: ['Test content']
          })
        ]),
        'Presentation'
      )
    })
  })

  it('shows create another presentation button after completion', async () => {
    const user = userEvent.setup()
    
    mockApiClient.uploadFile.mockResolvedValue({
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      uploadUrl: '/temp/test.mp3'
    })
    
    mockApiClient.processAudioToSlides.mockResolvedValue({
      title: 'Test Presentation',
      slides: [
        {
          slideNumber: 1,
          title: 'Test Slide',
          content: ['Test content'],
          speakerNotes: 'Test notes'
        }
      ],
      totalSlides: 1,
      generatedAt: '2024-01-01T00:00:00Z'
    })

    render(<Home />)
    
    // Upload file
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    await user.upload(input, file)
    
    // Wait for completion
    await waitFor(() => {
      expect(screen.getByText('Create Another Presentation')).toBeInTheDocument()
    })
    
    // Click to create another
    const anotherButton = screen.getByText('Create Another Presentation')
    await user.click(anotherButton)
    
    // Should return to initial state
    expect(screen.getByText('Record up to 3 minutes or upload an audio file')).toBeInTheDocument()
  })

  it('handles processing errors gracefully', async () => {
    const user = userEvent.setup()
    
    mockApiClient.uploadFile.mockResolvedValue({
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      uploadUrl: '/temp/test.mp3'
    })
    
    mockApiClient.processAudioToSlides.mockRejectedValue(new Error('Processing failed'))

    render(<Home />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    await waitFor(() => {
      expect(screen.getByText('Processing failed')).toBeInTheDocument()
    })
  })

  it('shows footer with technology credits', () => {
    render(<Home />)
    
    expect(screen.getByText('Powered by OpenAI Whisper and Claude Sonnet 4')).toBeInTheDocument()
  })

  it('converts API slide format to frontend format correctly', async () => {
    const user = userEvent.setup()
    
    const apiSlides = [
      {
        slideNumber: 1,
        title: 'API Slide',
        content: ['API content'],
        speakerNotes: 'API notes'
      }
    ]
    
    mockApiClient.uploadFile.mockResolvedValue({
      success: true,
      fileId: 'test-file-id',
      fileName: 'test.mp3',
      uploadUrl: '/temp/test.mp3'
    })
    
    mockApiClient.processAudioToSlides.mockResolvedValue({
      title: 'Test Presentation',
      slides: apiSlides,
      totalSlides: 1,
      generatedAt: '2024-01-01T00:00:00Z'
    })

    render(<Home />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    await user.upload(input, file)
    
    await waitFor(() => {
      expect(screen.getByText('API Slide')).toBeInTheDocument()
      expect(screen.getByText('API content')).toBeInTheDocument()
    })
  })
})