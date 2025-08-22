import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Import components directly
import AudioRecorder from '@/components/AudioRecorder'
import ProgressIndicator from '@/components/ProgressIndicator'
import SlideViewer from '@/components/SlideViewer'

describe('Component Integration Tests', () => {
  describe('AudioRecorder', () => {
    const mockOnAudioReady = jest.fn()

    beforeEach(() => {
      jest.clearAllMocks()
    })

    it('renders audio recorder interface', () => {
      render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
      
      expect(screen.getByText('Voice Recording')).toBeInTheDocument()
      expect(screen.getByText(/Record up to \d+ minutes or upload an audio file/)).toBeInTheDocument()
    })

    it('handles file upload with valid audio file', async () => {
      const user = userEvent.setup()
      render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
      
      const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
      const fileInput = screen.getByDisplayValue('') as HTMLInputElement
      
      await user.upload(fileInput, file)
      
      expect(mockOnAudioReady).toHaveBeenCalledWith(file, 'test.mp3')
    })

    it('shows custom max duration in UI', () => {
      render(<AudioRecorder onAudioReady={mockOnAudioReady} maxDuration={120} />)
      
      expect(screen.getByText('Record up to 2 minutes or upload an audio file')).toBeInTheDocument()
    })
  })

  describe('ProgressIndicator', () => {
    it('does not render when stage is idle', () => {
      const { container } = render(
        <ProgressIndicator currentStage="idle" />
      )
      
      expect(container.firstChild).toBeNull()
    })

    it('renders processing title when active', () => {
      render(
        <ProgressIndicator currentStage="uploading" />
      )
      
      expect(screen.getByText('Processing Your Audio')).toBeInTheDocument()
    })

    it('displays all processing stages', () => {
      render(
        <ProgressIndicator currentStage="uploading" />
      )
      
      expect(screen.getByText('Uploading Audio')).toBeInTheDocument()
      expect(screen.getByText('Voice to Text')).toBeInTheDocument()
      expect(screen.getByText('Creating Slides')).toBeInTheDocument()
      expect(screen.getByText('Finalizing')).toBeInTheDocument()
    })

    it('displays custom progress percentage when provided', () => {
      render(
        <ProgressIndicator 
          currentStage="transcribing" 
          progress={75}
        />
      )
      
      expect(screen.getByText('75% complete')).toBeInTheDocument()
    })

    it('shows completion message when completed', () => {
      render(
        <ProgressIndicator currentStage="completed" />
      )
      
      expect(screen.getByText('Processing Complete!')).toBeInTheDocument()
      expect(screen.getByText('Your presentation is ready!')).toBeInTheDocument()
    })

    it('displays error state correctly', () => {
      const errorMessage = 'Something went wrong'
      render(
        <ProgressIndicator 
          currentStage="error" 
          error={errorMessage}
        />
      )
      
      expect(screen.getByText(errorMessage)).toBeInTheDocument()
    })
  })

  describe('SlideViewer Basic Tests', () => {
    const mockSlides = [
      {
        id: 'slide-1',
        title: 'Introduction',
        content: ['Welcome to our presentation'],
        speakerNotes: 'Start with enthusiasm'
      }
    ]

    const mockOnExportHTML = jest.fn()
    const mockOnExportPDF = jest.fn()

    beforeEach(() => {
      jest.clearAllMocks()
    })

    it('renders empty state when no slides provided', () => {
      render(
        <SlideViewer
          slides={[]}
          onExportHTML={mockOnExportHTML}
          onExportPDF={mockOnExportPDF}
        />
      )
      
      expect(screen.getByText('No slides to display. Please generate slides first.')).toBeInTheDocument()
    })

    it('renders slide viewer with slides', () => {
      render(
        <SlideViewer
          slides={mockSlides}
          onExportHTML={mockOnExportHTML}
          onExportPDF={mockOnExportPDF}
        />
      )
      
      expect(screen.getByText('Presentation Preview')).toBeInTheDocument()
      expect(screen.getByText('Introduction')).toBeInTheDocument()
    })

    it('calls export functions when buttons clicked', async () => {
      const user = userEvent.setup()
      
      render(
        <SlideViewer
          slides={mockSlides}
          onExportHTML={mockOnExportHTML}
          onExportPDF={mockOnExportPDF}
        />
      )
      
      const htmlButton = screen.getByText('Export HTML')
      const pdfButton = screen.getByText('Export PDF')
      
      await user.click(htmlButton)
      await user.click(pdfButton)
      
      expect(mockOnExportHTML).toHaveBeenCalledTimes(1)
      expect(mockOnExportPDF).toHaveBeenCalledTimes(1)
    })
  })
})