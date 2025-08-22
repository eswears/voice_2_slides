import React from 'react'
import { render, screen } from '@testing-library/react'
import ProgressIndicator from '@/components/ProgressIndicator'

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

  it('renders completion title when completed', () => {
    render(
      <ProgressIndicator currentStage="completed" />
    )
    
    expect(screen.getByText('Processing Complete!')).toBeInTheDocument()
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

  it('shows correct stage descriptions', () => {
    render(
      <ProgressIndicator currentStage="transcribing" />
    )
    
    expect(screen.getByText('Processing your audio file...')).toBeInTheDocument()
    expect(screen.getByText('Converting speech to text...')).toBeInTheDocument()
    expect(screen.getByText('Generating presentation content...')).toBeInTheDocument()
    expect(screen.getByText('Preparing your presentation...')).toBeInTheDocument()
  })

  it('highlights current stage correctly', () => {
    render(
      <ProgressIndicator currentStage="generating" />
    )
    
    // Active stage should have blue text
    const activeStage = screen.getByText('Creating Slides')
    expect(activeStage).toHaveClass('text-blue-700')
  })

  it('shows completed stages with green styling', () => {
    render(
      <ProgressIndicator currentStage="generating" />
    )
    
    // Previous stages should appear completed
    const uploadingStage = screen.getByText('Uploading Audio')
    expect(uploadingStage).toHaveClass('text-green-700')
  })

  it('shows pending stages with gray styling', () => {
    render(
      <ProgressIndicator currentStage="uploading" />
    )
    
    // Future stages should appear pending
    const generatingStage = screen.getByText('Creating Slides')
    expect(generatingStage).toHaveClass('text-gray-500')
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

  it('renders progress bar for non-completed stages', () => {
    render(
      <ProgressIndicator currentStage="transcribing" />
    )
    
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument()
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

  it('falls back to step-based progress when no percentage provided', () => {
    render(
      <ProgressIndicator currentStage="generating" />
    )
    
    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument()
  })

  it('shows completion message when completed', () => {
    render(
      <ProgressIndicator currentStage="completed" />
    )
    
    expect(screen.getByText('Your presentation is ready!')).toBeInTheDocument()
  })

  it('does not show progress bar when completed', () => {
    render(
      <ProgressIndicator currentStage="completed" />
    )
    
    expect(screen.queryByText(/Step \d+ of \d+/)).not.toBeInTheDocument()
  })

  it('does not show progress bar when in error state', () => {
    render(
      <ProgressIndicator 
        currentStage="error" 
        error="Test error"
      />
    )
    
    expect(screen.queryByText(/Step \d+ of \d+/)).not.toBeInTheDocument()
  })

  it('shows active indicator for current stage', () => {
    const { container } = render(
      <ProgressIndicator currentStage="transcribing" />
    )
    
    // Should have animated pulse indicator for active stage
    const pulseIndicator = container.querySelector('.animate-pulse')
    expect(pulseIndicator).toBeInTheDocument()
  })

  it('renders connection lines between stages', () => {
    const { container } = render(
      <ProgressIndicator currentStage="transcribing" />
    )
    
    // Should have connection lines between stages
    const connectionLines = container.querySelectorAll('.h-8')
    expect(connectionLines.length).toBeGreaterThan(0)
  })

  it('handles all stage transitions correctly', () => {
    const stages = ['uploading', 'transcribing', 'generating', 'exporting'] as const
    
    stages.forEach(stage => {
      const { rerender } = render(
        <ProgressIndicator currentStage={stage} />
      )
      
      expect(screen.getByText('Processing Your Audio')).toBeInTheDocument()
      
      rerender(<ProgressIndicator currentStage="idle" />)
    })
  })

  it('displays error banner with proper styling', () => {
    render(
      <ProgressIndicator 
        currentStage="error" 
        error="Network connection failed"
      />
    )
    
    const errorText = screen.getByText('Network connection failed')
    expect(errorText).toBeInTheDocument()
    expect(errorText).toHaveClass('text-red-700')
  })

  it('shows progress bar for non-completed stages', () => {
    const { container } = render(
      <ProgressIndicator 
        currentStage="transcribing" 
        progress={60}
      />
    )
    
    const progressBar = container.querySelector('.bg-blue-500')
    expect(progressBar).toBeInTheDocument()
  })

  it('renders progress bar for step-based progress', () => {
    const { container } = render(
      <ProgressIndicator currentStage="generating" />
    )
    
    const progressBar = container.querySelector('.bg-blue-500')
    expect(progressBar).toBeInTheDocument()
  })
})