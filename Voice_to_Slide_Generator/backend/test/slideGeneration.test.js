const SlideGeneratorService = require('../services/slideGenerator');

// Mock transcription data based on the AI coding development audio
const mockTranscription = `
Welcome to our exploration of AI-powered development and how it's revolutionizing the way we write code. Today we'll dive into the incredible capabilities of modern AI coding assistants and how they're transforming software development workflows.

Artificial intelligence in coding isn't just about autocomplete anymore. We're seeing sophisticated tools that can understand context, generate entire functions, debug complex issues, and even suggest architectural improvements. The integration of AI into development environments is creating unprecedented productivity gains.

Let me share some real-world examples. Developers using AI assistants report 40-60% faster coding speeds, significantly reduced debugging time, and improved code quality. The AI doesn't just write code - it helps with documentation, explains complex algorithms, and assists with code reviews.

However, this transformation comes with important considerations. We need to maintain code security, ensure proper review processes, and help developers evolve their skills alongside these powerful tools. The key is finding the right balance between automation and human creativity.

Looking forward, we're moving toward fully integrated AI development environments where AI pair programming becomes the standard. This isn't about replacing developers - it's about amplifying human capabilities and freeing us to focus on higher-level problem solving and innovation.

The future of coding is collaborative, intelligent, and incredibly exciting. We're just at the beginning of this transformation, and the possibilities are endless.
`;

describe('Slide Generation Service', () => {
  let slideGenerator;

  beforeEach(() => {
    slideGenerator = new SlideGeneratorService();
  });

  test('should generate slides with mock data when API key not available', async () => {
    // Test with mock data when API key is not set
    const originalApiKey = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    const result = await slideGenerator.generateMockSlides(mockTranscription, 5);
    
    expect(result.success).toBe(true);
    expect(result.presentation).toBeDefined();
    expect(result.presentation.slides).toHaveLength(5);
    expect(result.presentation.title).toBeTruthy();
    
    // Restore API key
    process.env.ANTHROPIC_API_KEY = originalApiKey;
  });

  test('should validate presentation structure', () => {
    const validPresentation = {
      title: "Test Presentation",
      slides: [
        {
          slideNumber: 1,
          title: "Slide 1",
          content: ["Point 1", "Point 2"],
          speakerNotes: "These are speaker notes for testing purposes.",
          layout: "title"
        }
      ],
      totalSlides: 1
    };

    expect(() => slideGenerator.validatePresentation(validPresentation, 1)).not.toThrow();
  });

  test('should throw error for invalid presentation', () => {
    const invalidPresentation = {
      title: "",
      slides: [],
      totalSlides: 0
    };

    expect(() => slideGenerator.validatePresentation(invalidPresentation, 5))
      .toThrow('Presentation validation failed');
  });

  test('should parse slide content correctly', () => {
    const jsonContent = `{
      "title": "Test Presentation",
      "slides": [
        {
          "slideNumber": 1,
          "title": "Introduction",
          "content": ["Point 1", "Point 2"],
          "speakerNotes": "Speaker notes here",
          "layout": "title"
        }
      ],
      "totalSlides": 1
    }`;

    const result = slideGenerator.parseSlideContent(jsonContent);
    
    expect(result.title).toBe("Test Presentation");
    expect(result.slides).toHaveLength(1);
    expect(result.slides[0].title).toBe("Introduction");
    expect(result.slides[0].content).toEqual(["Point 1", "Point 2"]);
  });

  test('should handle malformed JSON gracefully', () => {
    const malformedJson = "This is not valid JSON";
    
    expect(() => slideGenerator.parseSlideContent(malformedJson))
      .toThrow('Failed to parse generated slide content');
  });
});

// Integration test function for manual testing
async function testSlideGeneration() {
  console.log('Testing slide generation with development transcription...');
  
  const slideGenerator = new SlideGeneratorService();
  
  try {
    let result;
    
    if (process.env.ANTHROPIC_API_KEY) {
      console.log('Using real Claude API...');
      result = await slideGenerator.generateSlides(mockTranscription, 5);
    } else {
      console.log('No API key found, using mock data...');
      result = await slideGenerator.generateMockSlides(mockTranscription, 5);
    }
    
    if (result.success) {
      console.log('✅ Slide generation successful!');
      console.log(`Title: ${result.presentation.title}`);
      console.log(`Slides generated: ${result.presentation.totalSlides}`);
      
      result.presentation.slides.forEach((slide, index) => {
        console.log(`\nSlide ${slide.slideNumber}: ${slide.title}`);
        console.log(`Content points: ${slide.content.length}`);
        console.log(`Speaker notes length: ${slide.speakerNotes.length} chars`);
      });
    } else {
      console.error('❌ Slide generation failed:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
}

// Export for manual testing
module.exports = { testSlideGeneration, mockTranscription };

// Run test if this file is executed directly
if (require.main === module) {
  testSlideGeneration();
}