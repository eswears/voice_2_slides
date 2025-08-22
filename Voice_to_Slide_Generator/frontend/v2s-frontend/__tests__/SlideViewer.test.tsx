import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SlideViewer from '@/components/SlideViewer'

const mockSlides = [
  {
    id: 'slide-1',
    title: 'Introduction',
    content: ['Welcome to our presentation', 'Overview of key topics'],
    speakerNotes: 'Start with enthusiasm and energy'
  },
  {
    id: 'slide-2',
    title: 'Main Content',
    content: ['First main point', 'Second main point', 'Supporting details'],
    speakerNotes: 'Emphasize the importance of each point'
  },
  {
    id: 'slide-3',
    title: 'Conclusion',
    content: ['Summary of key points', 'Next steps'],
    speakerNotes: 'End with a call to action'
  }
]

describe('SlideViewer', () => {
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
    expect(screen.getByText('Slides (3)')).toBeInTheDocument()
  })

  it('displays first slide content initially', () => {
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    expect(screen.getByText('Welcome to our presentation')).toBeInTheDocument()
    expect(screen.getByText('Overview of key topics')).toBeInTheDocument()
  })

  it('shows slide counter', () => {
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
  })

  it('navigates to specific slide when sidebar button clicked', async () => {
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const slide3Button = screen.getByText('3. Conclusion')
    await user.click(slide3Button)
    
    expect(screen.getByText('Summary of key points')).toBeInTheDocument()
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
  })

  it('highlights current slide in sidebar', () => {
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const currentSlideButton = screen.getByText('1. Introduction').closest('button')
    expect(currentSlideButton).toHaveClass('bg-blue-50', 'border-blue-300', 'text-blue-700')
  })

  it('toggles speaker notes when button clicked', async () => {
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const notesButton = screen.getByText('Speaker Notes')
    await user.click(notesButton)
    
    expect(screen.getByText('Speaker Notes - Slide 1')).toBeInTheDocument()
    expect(screen.getByText('Start with enthusiasm and energy')).toBeInTheDocument()
  })

  it('hides speaker notes when toggled off', async () => {
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const notesButton = screen.getByText('Speaker Notes')
    
    // Toggle on
    await user.click(notesButton)
    expect(screen.getByText('Start with enthusiasm and energy')).toBeInTheDocument()
    
    // Toggle off
    await user.click(notesButton)
    expect(screen.queryByText('Start with enthusiasm and energy')).not.toBeInTheDocument()
  })

  it('calls onExportHTML when HTML export button clicked', async () => {
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const htmlButton = screen.getByText('Export HTML')
    await user.click(htmlButton)
    
    expect(mockOnExportHTML).toHaveBeenCalledTimes(1)
  })

  it('calls onExportPDF when PDF export button clicked', async () => {
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const pdfButton = screen.getByText('Export PDF')
    await user.click(pdfButton)
    
    expect(mockOnExportPDF).toHaveBeenCalledTimes(1)
  })

  it('shows bullet points for slide content', () => {
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    // Should show bullet points (dots) for each content item
    const bulletPoints = screen.getAllByText(/Welcome to our presentation|Overview of key topics/)
    expect(bulletPoints).toHaveLength(2)
  })

  it('displays slide information in sidebar', () => {
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    expect(screen.getAllByText('2 bullet points')).toHaveLength(2)
    expect(screen.getAllByText('3 bullet points')).toHaveLength(1)
  })

  it('shows appropriate message when no speaker notes', async () => {
    const slideWithoutNotes = [{
      ...mockSlides[0],
      speakerNotes: ''
    }]
    
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={slideWithoutNotes}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    const notesButton = screen.getByText('Speaker Notes')
    await user.click(notesButton)
    
    expect(screen.getByText('No speaker notes for this slide.')).toBeInTheDocument()
  })

  it('shows keyboard shortcuts hint', () => {
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    expect(screen.getByText('Use ← → arrow keys or click the navigation buttons to browse slides')).toBeInTheDocument()
  })

  it('renders navigation buttons', () => {
    const { container } = render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    // Should have navigation buttons (we'll test them by their container presence)
    const slideArea = container.querySelector('.aspect-video')
    expect(slideArea).toBeInTheDocument()
  })

  it('updates speaker notes when changing slides via sidebar', async () => {
    const user = userEvent.setup()
    render(
      <SlideViewer
        slides={mockSlides}
        onExportHTML={mockOnExportHTML}
        onExportPDF={mockOnExportPDF}
      />
    )
    
    // Show speaker notes
    const notesButton = screen.getByText('Speaker Notes')
    await user.click(notesButton)
    
    expect(screen.getByText('Start with enthusiasm and energy')).toBeInTheDocument()
    
    // Navigate to different slide via sidebar
    const slide2Button = screen.getByText('2. Main Content')
    await user.click(slide2Button)
    
    expect(screen.getByText('Emphasize the importance of each point')).toBeInTheDocument()
    expect(screen.queryByText('Start with enthusiasm and energy')).not.toBeInTheDocument()
  })
})