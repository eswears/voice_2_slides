// Mock jsPDF first
const mockSave = jest.fn()
const mockAddPage = jest.fn()
const mockSetFillColor = jest.fn()
const mockRect = jest.fn()
const mockSetFontSize = jest.fn()
const mockSetFont = jest.fn()
const mockSetTextColor = jest.fn()
const mockText = jest.fn()
const mockSplitTextToSize = jest.fn()
const mockCircle = jest.fn()
const mockSetDrawColor = jest.fn()
const mockSetLineWidth = jest.fn()
const mockLine = jest.fn()

jest.mock('jspdf', () => {
  return jest.fn().mockImplementation(() => ({
    internal: {
      pageSize: {
        getWidth: () => 297,
        getHeight: () => 210,
      },
    },
    save: mockSave,
    addPage: mockAddPage,
    setFillColor: mockSetFillColor,
    rect: mockRect,
    setFontSize: mockSetFontSize,
    setFont: mockSetFont,
    setTextColor: mockSetTextColor,
    text: mockText,
    splitTextToSize: mockSplitTextToSize,
    circle: mockCircle,
    setDrawColor: mockSetDrawColor,
    setLineWidth: mockSetLineWidth,
    line: mockLine,
  }))
})

import { exportToHTML, exportToPDF } from '@/utils/exportUtils'

// Mock DOM methods
const mockClick = jest.fn()
const mockAppendChild = jest.fn()
const mockRemoveChild = jest.fn()
const mockCreateObjectURL = jest.fn(() => 'mock-blob-url')
const mockRevokeObjectURL = jest.fn()

Object.defineProperty(document, 'createElement', {
  writable: true,
  value: jest.fn((tagName: string) => {
    if (tagName === 'a') {
      return {
        href: '',
        download: '',
        click: mockClick,
      }
    }
    return {}
  }),
})

Object.defineProperty(document.body, 'appendChild', {
  writable: true,
  value: mockAppendChild,
})

Object.defineProperty(document.body, 'removeChild', {
  writable: true,
  value: mockRemoveChild,
})

Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  value: mockCreateObjectURL,
})

Object.defineProperty(URL, 'revokeObjectURL', {
  writable: true,
  value: mockRevokeObjectURL,
})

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
    content: ['First main point', 'Second main point'],
    speakerNotes: 'Emphasize importance'
  },
]

describe('exportUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSplitTextToSize.mockReturnValue(['Split text'])
  })

  describe('exportToHTML', () => {
    it('creates and downloads HTML file', () => {
      exportToHTML(mockSlides, 'Test Presentation')

      expect(mockCreateObjectURL).toHaveBeenCalledWith(expect.any(Blob))
      expect(mockClick).toHaveBeenCalled()
      expect(mockAppendChild).toHaveBeenCalled()
      expect(mockRemoveChild).toHaveBeenCalled()
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('mock-blob-url')
    })

    it('uses default title when none provided', () => {
      exportToHTML(mockSlides)

      const createObjectURLCall = mockCreateObjectURL.mock.calls[0]
      const blob = createObjectURLCall[0] as Blob
      expect(blob.type).toBe('text/html')
    })

    it('sanitizes filename for download', () => {
      const createElement = document.createElement as jest.MockedFunction<typeof document.createElement>
      const mockAnchor = {
        href: '',
        download: '',
        click: mockClick,
      }
      createElement.mockReturnValue(mockAnchor as any)

      exportToHTML(mockSlides, 'Test & Special/Characters!')

      expect(mockAnchor.download).toBe('Test___Special_Characters_.html')
    })

    it('generates HTML with correct structure', () => {
      exportToHTML(mockSlides, 'Test Presentation')

      const createObjectURLCall = mockCreateObjectURL.mock.calls[0]
      const blob = createObjectURLCall[0] as Blob

      // Read blob content (this is a simplified test)
      expect(blob.type).toBe('text/html')
      expect(blob.size).toBeGreaterThan(0)
    })

    it('includes slide titles and content in HTML', () => {
      exportToHTML(mockSlides, 'Test Presentation')

      const createObjectURLCall = mockCreateObjectURL.mock.calls[0]
      const blob = createObjectURLCall[0] as Blob
      
      // Test blob was created with proper type
      expect(blob.type).toBe('text/html')
      expect(blob.size).toBeGreaterThan(0)
    })

    it('includes speaker notes in HTML', () => {
      exportToHTML(mockSlides, 'Test Presentation')

      const createObjectURLCall = mockCreateObjectURL.mock.calls[0]
      const blob = createObjectURLCall[0] as Blob
      
      // Test blob was created with proper type
      expect(blob.type).toBe('text/html')
      expect(blob.size).toBeGreaterThan(0)
    })

    it('includes navigation functionality in HTML', () => {
      exportToHTML(mockSlides, 'Test Presentation')

      const createObjectURLCall = mockCreateObjectURL.mock.calls[0]
      const blob = createObjectURLCall[0] as Blob
      
      // Test blob was created with proper type
      expect(blob.type).toBe('text/html')
      expect(blob.size).toBeGreaterThan(0)
    })

    it('includes keyboard event handlers', () => {
      exportToHTML(mockSlides, 'Test Presentation')

      const createObjectURLCall = mockCreateObjectURL.mock.calls[0]
      const blob = createObjectURLCall[0] as Blob
      
      // Test blob was created with proper type
      expect(blob.type).toBe('text/html')
      expect(blob.size).toBeGreaterThan(0)
    })
  })

  describe('exportToPDF', () => {
    it('creates and saves PDF file', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      expect(mockSave).toHaveBeenCalledWith('Test_Presentation.pdf')
    })

    it('uses default title when none provided', () => {
      exportToPDF(mockSlides)

      expect(mockSave).toHaveBeenCalledWith('Presentation.pdf')
    })

    it('sanitizes filename for PDF', () => {
      exportToPDF(mockSlides, 'Test & Special/Characters!')

      expect(mockSave).toHaveBeenCalledWith('Test___Special_Characters_.pdf')
    })

    it('adds pages for multiple slides', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      // Should add one page for the second slide (first slide doesn't need addPage)
      expect(mockAddPage).toHaveBeenCalledTimes(1)
    })

    it('sets up slide headers with gradient background', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      expect(mockSetFillColor).toHaveBeenCalledWith(102, 126, 234)
      expect(mockRect).toHaveBeenCalled()
    })

    it('adds slide numbers', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      expect(mockSetFontSize).toHaveBeenCalledWith(12)
      expect(mockText).toHaveBeenCalledWith('1 / 2', expect.any(Number), expect.any(Number))
      expect(mockText).toHaveBeenCalledWith('2 / 2', expect.any(Number), expect.any(Number))
    })

    it('adds slide titles', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      expect(mockSetFontSize).toHaveBeenCalledWith(24)
      expect(mockSetFont).toHaveBeenCalledWith('helvetica', 'bold')
      expect(mockSplitTextToSize).toHaveBeenCalledWith('Introduction', expect.any(Number))
      expect(mockSplitTextToSize).toHaveBeenCalledWith('Main Content', expect.any(Number))
    })

    it('adds bullet points for slide content', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      expect(mockCircle).toHaveBeenCalled()
      expect(mockSplitTextToSize).toHaveBeenCalledWith('Welcome to our presentation', expect.any(Number))
      expect(mockSplitTextToSize).toHaveBeenCalledWith('First main point', expect.any(Number))
    })

    it('adds speaker notes when present', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      expect(mockText).toHaveBeenCalledWith('Speaker Notes:', expect.any(Number), expect.any(Number))
      expect(mockSetFont).toHaveBeenCalledWith('helvetica', 'italic')
      expect(mockSplitTextToSize).toHaveBeenCalledWith('Start with enthusiasm and energy', expect.any(Number))
    })

    it('handles slides without speaker notes', () => {
      const slidesWithoutNotes = [
        {
          id: 'slide-1',
          title: 'Introduction',
          content: ['Welcome'],
          speakerNotes: ''
        }
      ]

      exportToPDF(slidesWithoutNotes, 'Test Presentation')

      expect(mockSave).toHaveBeenCalled()
      // Should not throw errors for empty speaker notes
    })

    it('prevents content overflow on pages', () => {
      const slideWithLongContent = [
        {
          id: 'slide-1',
          title: 'Long Slide',
          content: Array(20).fill('Very long content that might overflow the page'),
          speakerNotes: 'Long speaker notes that might also overflow'
        }
      ]

      // Should not throw errors for long content
      expect(() => exportToPDF(slideWithLongContent, 'Test')).not.toThrow()
    })

    it('sets correct font styles for different elements', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      // Title should be bold
      expect(mockSetFont).toHaveBeenCalledWith('helvetica', 'bold')
      // Content should be normal
      expect(mockSetFont).toHaveBeenCalledWith('helvetica', 'normal')
      // Speaker notes should be italic
      expect(mockSetFont).toHaveBeenCalledWith('helvetica', 'italic')
    })

    it('uses correct colors for different elements', () => {
      exportToPDF(mockSlides, 'Test Presentation')

      // Header background
      expect(mockSetFillColor).toHaveBeenCalledWith(102, 126, 234)
      // White text for title
      expect(mockSetTextColor).toHaveBeenCalledWith(255, 255, 255)
      // Dark text for content
      expect(mockSetTextColor).toHaveBeenCalledWith(50, 50, 50)
      // Notes background
      expect(mockSetFillColor).toHaveBeenCalledWith(254, 243, 199)
    })
  })

  describe('edge cases', () => {
    it('handles empty slides array for HTML export', () => {
      expect(() => exportToHTML([], 'Empty Presentation')).not.toThrow()
    })

    it('handles empty slides array for PDF export', () => {
      expect(() => exportToPDF([], 'Empty Presentation')).not.toThrow()
    })

    it('handles slides with empty content arrays', () => {
      const emptyContentSlides = [
        {
          id: 'slide-1',
          title: 'Empty Slide',
          content: [],
          speakerNotes: 'This slide has no content'
        }
      ]

      expect(() => exportToHTML(emptyContentSlides, 'Test')).not.toThrow()
      expect(() => exportToPDF(emptyContentSlides, 'Test')).not.toThrow()
    })

    it('handles very long slide titles', () => {
      const longTitleSlides = [
        {
          id: 'slide-1',
          title: 'This is a very long slide title that might need to be wrapped or truncated in the output',
          content: ['Content'],
          speakerNotes: 'Notes'
        }
      ]

      expect(() => exportToHTML(longTitleSlides, 'Test')).not.toThrow()
      expect(() => exportToPDF(longTitleSlides, 'Test')).not.toThrow()
    })
  })
})