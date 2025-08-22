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

async function testSlideGeneration() {
  console.log('🧪 Testing slide generation with development transcription...');
  console.log('=' .repeat(60));
  
  const slideGenerator = new SlideGeneratorService();
  
  try {
    let result;
    
    if (process.env.ANTHROPIC_API_KEY) {
      console.log('🔑 Using real Claude API...');
      result = await slideGenerator.generateSlides(mockTranscription, 5);
    } else {
      console.log('🎭 No API key found, using mock data...');
      result = await slideGenerator.generateMockSlides(mockTranscription, 5);
    }
    
    if (result.success) {
      console.log('✅ Slide generation successful!');
      console.log(`📋 Title: ${result.presentation.title}`);
      console.log(`📊 Slides generated: ${result.presentation.totalSlides}`);
      console.log(`🕒 Generated at: ${result.presentation.generatedAt}`);
      console.log('');
      
      result.presentation.slides.forEach((slide, index) => {
        console.log(`📄 Slide ${slide.slideNumber}: ${slide.title}`);
        console.log(`   Layout: ${slide.layout}`);
        console.log(`   Content points: ${slide.content.length}`);
        console.log(`   Content: ${slide.content.slice(0, 2).join('; ')}${slide.content.length > 2 ? '...' : ''}`);
        console.log(`   Speaker notes: ${slide.speakerNotes.substring(0, 80)}...`);
        console.log('');
      });
      
      console.log('🔍 Validation tests:');
      
      // Test validation
      try {
        slideGenerator.validatePresentation(result.presentation, 5);
        console.log('✅ Presentation validation passed');
      } catch (error) {
        console.log('❌ Presentation validation failed:', error.message);
      }
      
      // Test content parsing
      const jsonString = JSON.stringify(result.presentation, null, 2);
      try {
        const parsed = slideGenerator.parseSlideContent(jsonString);
        console.log('✅ Content parsing test passed');
      } catch (error) {
        console.log('❌ Content parsing test failed:', error.message);
      }
      
    } else {
      console.error('❌ Slide generation failed:');
      console.error(`   Error: ${result.error}`);
      console.error(`   Message: ${result.message}`);
      console.error(`   Retryable: ${result.retryable}`);
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
    console.error('Stack:', error.stack);
  }
  
  console.log('=' .repeat(60));
  console.log('🎯 Test completed');
}

// Test individual functions
function testValidation() {
  console.log('🧪 Testing validation functions...');
  
  const slideGenerator = new SlideGeneratorService();
  
  // Test valid presentation
  const validPresentation = {
    title: "Test Presentation",
    slides: [
      {
        slideNumber: 1,
        title: "Introduction",
        content: ["Point 1", "Point 2"],
        speakerNotes: "These are comprehensive speaker notes for testing purposes.",
        layout: "title"
      }
    ],
    totalSlides: 1
  };
  
  try {
    slideGenerator.validatePresentation(validPresentation, 1);
    console.log('✅ Valid presentation test passed');
  } catch (error) {
    console.log('❌ Valid presentation test failed:', error.message);
  }
  
  // Test invalid presentation
  const invalidPresentation = {
    title: "",
    slides: [],
    totalSlides: 0
  };
  
  try {
    slideGenerator.validatePresentation(invalidPresentation, 5);
    console.log('❌ Invalid presentation test should have failed');
  } catch (error) {
    console.log('✅ Invalid presentation correctly rejected:', error.message);
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Starting Agent-3 Content-AI Tests');
  console.log('🎯 Phase 1C: AI Slide Generation Engine');
  console.log('');
  
  testValidation();
  console.log('');
  await testSlideGeneration();
}

// Run if executed directly
if (require.main === module) {
  runAllTests();
}

module.exports = { testSlideGeneration, mockTranscription, runAllTests };