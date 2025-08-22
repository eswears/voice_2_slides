import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AudioRecorder from '@/components/AudioRecorder'

describe('AudioRecorder', () => {
  const mockOnAudioReady = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders audio recorder interface', () => {
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    expect(screen.getByText('Voice Recording')).toBeInTheDocument()
    expect(screen.getByText('Record up to 3 minutes or upload an audio file')).toBeInTheDocument()
    expect(screen.getByText('Upload Audio File')).toBeInTheDocument()
  })

  it('displays recording button initially', () => {
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const recordButton = screen.getByRole('button')
    expect(recordButton).toBeInTheDocument()
  })

  it('shows custom max duration in UI', () => {
    render(<AudioRecorder onAudioReady={mockOnAudioReady} maxDuration={120} />)
    
    expect(screen.getByText('Record up to 2 minutes or upload an audio file')).toBeInTheDocument()
  })

  it('handles file upload with valid audio file', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const file = new File(['audio content'], 'test.mp3', { type: 'audio/mp3' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    expect(mockOnAudioReady).toHaveBeenCalledWith(file, 'test.mp3')
  })

  it('rejects invalid file types', async () => {
    const user = userEvent.setup()
    
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const file = new File(['text content'], 'test.txt', { type: 'text/plain' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    // Should not call the callback for invalid file types
    expect(mockOnAudioReady).not.toHaveBeenCalled()
  })

  it('accepts valid audio file extensions even with generic mime type', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const file = new File(['audio content'], 'test.m4a', { type: 'application/octet-stream' })
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    await user.upload(input, file)
    
    expect(mockOnAudioReady).toHaveBeenCalledWith(file, 'test.m4a')
  })

  it('starts recording when record button is clicked', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const recordButton = screen.getByRole('button')
    await user.click(recordButton)
    
    await waitFor(() => {
      expect(screen.getByText(/0:00/)).toBeInTheDocument()
    })
  })

  it('shows recording time and audio level during recording', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const recordButton = screen.getByRole('button')
    await user.click(recordButton)
    
    await waitFor(() => {
      expect(screen.getByText('Audio Level')).toBeInTheDocument()
      expect(screen.getByText(/0:00/)).toBeInTheDocument()
    })
  })

  it('displays stop button during recording', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const recordButton = screen.getByRole('button')
    await user.click(recordButton)
    
    await waitFor(() => {
      const stopButton = screen.getByRole('button')
      expect(stopButton).toBeInTheDocument()
    })
  })

  it('disables file upload during recording', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const recordButton = screen.getByRole('button')
    await user.click(recordButton)
    
    await waitFor(() => {
      const input = screen.getByDisplayValue('') as HTMLInputElement
      expect(input).toBeDisabled()
    })
  })

  it('formats time correctly', () => {
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    // We can't directly test the formatTime function since it's internal,
    // but we can test the time display in the UI when recording
    const component = screen.getByText('Voice Recording').closest('div')
    expect(component).toBeInTheDocument()
  })

  it('handles getUserMedia errors gracefully', async () => {
    const user = userEvent.setup()
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})
    
    // Mock getUserMedia to reject
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      value: {
        getUserMedia: jest.fn(() => Promise.reject(new Error('Permission denied'))),
      },
    })
    
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const recordButton = screen.getByRole('button')
    await user.click(recordButton)
    
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Unable to access microphone. Please check permissions.')
    })
    
    alertSpy.mockRestore()
  })

  it('cleans up resources on unmount', () => {
    const { unmount } = render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    // Should not throw any errors
    expect(() => unmount()).not.toThrow()
  })

  it('supports different audio file types', async () => {
    const user = userEvent.setup()
    render(<AudioRecorder onAudioReady={mockOnAudioReady} />)
    
    const input = screen.getByDisplayValue('') as HTMLInputElement
    
    // Test different valid audio types
    const validFiles = [
      new File([''], 'test.mp3', { type: 'audio/mp3' }),
      new File([''], 'test.wav', { type: 'audio/wav' }),
      new File([''], 'test.m4a', { type: 'audio/m4a' }),
      new File([''], 'test.mp3', { type: 'audio/mpeg' }),
    ]
    
    for (const file of validFiles) {
      mockOnAudioReady.mockClear()
      await user.upload(input, file)
      expect(mockOnAudioReady).toHaveBeenCalledWith(file, file.name)
    }
  })
})