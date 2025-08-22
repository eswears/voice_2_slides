const Anthropic = require('@anthropic-ai/sdk');

class SlideGeneratorService {
  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  async generateSlides(transcription, slideCount = null, preferences = {}) {
    try {
      console.log('\n========== SLIDE GENERATION START ==========');
      console.log('Transcription length:', transcription.length, 'characters');
      console.log('Word count:', transcription.split(/\s+/).length, 'words');
      console.log('Preferences:', JSON.stringify(preferences, null, 2));
      
      // Calculate optimal slide count based on content length and complexity
      const optimalSlideCount = preferences.numberOfSlides || slideCount || this.calculateOptimalSlideCount(transcription);
      console.log('Optimal slide count calculated:', optimalSlideCount);
      
      const prompt = this.buildSlideGenerationPrompt(transcription, optimalSlideCount, preferences);
      console.log('\n--- PROMPT TO AI (first 500 chars) ---');
      console.log(prompt.substring(0, 500) + '...');
      console.log('Total prompt length:', prompt.length, 'characters');
      
      console.log('\n--- SENDING TO CLAUDE AI ---');
      console.log('Model: claude-3-5-sonnet-20241022');
      console.log('Max tokens: 4000');
      console.log('Temperature: 0.3');
      
      const startTime = Date.now();
      const response = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        temperature: 0.3,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });
      const responseTime = Date.now() - startTime;
      
      console.log(`\n--- AI RESPONSE RECEIVED (${responseTime}ms) ---`);
      const generatedContent = response.content[0].text;
      console.log('Response length:', generatedContent.length, 'characters');
      console.log('Response preview (first 300 chars):', generatedContent.substring(0, 300) + '...');
      
      console.log('\n--- PARSING AI RESPONSE ---');
      const presentation = this.parseSlideContent(generatedContent);
      
      console.log('\n--- PRESENTATION PARSED ---');
      console.log('Title:', presentation.title);
      console.log('Number of slides generated:', presentation.slides?.length || 0);
      if (presentation.topicAnalysis) {
        console.log('Topic identified:', presentation.topicAnalysis.mainTopic);
        console.log('Topic type:', presentation.topicAnalysis.topicType);
      }
      
      // Log first slide as example
      if (presentation.slides && presentation.slides.length > 0) {
        console.log('\n--- FIRST SLIDE EXAMPLE ---');
        console.log('Title:', presentation.slides[0].title);
        console.log('Bullets:', presentation.slides[0].content?.length || 0, 'points');
        if (presentation.slides[0].content && presentation.slides[0].content.length > 0) {
          console.log('First bullet:', presentation.slides[0].content[0]);
        }
        console.log('Speaker notes length:', presentation.slides[0].speakerNotes?.length || 0, 'characters');
      }
      
      // Validate the presentation meets requirements
      console.log('\n--- VALIDATING PRESENTATION ---');
      this.validatePresentation(presentation, optimalSlideCount);
      
      // Add preferences metadata to presentation
      if (preferences.backgroundColor || preferences.theme || preferences.tone) {
        presentation.metadata = {
          backgroundColor: preferences.backgroundColor,
          theme: preferences.tone || preferences.theme,
          includeImages: preferences.includeImages,
          userPreferences: preferences.additionalNotes
        };
      }
      
      console.log('✓ Validation passed');
      console.log('========== SLIDE GENERATION COMPLETE ==========\n');
      
      return {
        success: true,
        presentation: {
          ...presentation,
          generatedAt: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('\n========== SLIDE GENERATION ERROR ==========');
      console.error('Error type:', error.name);
      console.error('Error message:', error.message);
      if (error.response) {
        console.error('API Response:', error.response);
      }
      console.error('Full error:', error);
      console.error('==========================================\n');
      return {
        success: false,
        error: 'GENERATION_FAILED',
        message: error.message || 'Failed to generate slides',
        retryable: true
      };
    }
  }

  calculateOptimalSlideCount(transcription) {
    const wordCount = transcription.split(/\s+/).length;
    const sentences = transcription.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
    
    // Count complexity indicators more comprehensively
    const complexityIndicators = [
      'however', 'furthermore', 'moreover', 'additionally', 'consequently', 
      'therefore', 'meanwhile', 'in contrast', 'on the other hand', 'specifically',
      'for example', 'in particular', 'that is', 'in other words', 'importantly',
      'firstly', 'secondly', 'thirdly', 'finally', 'next', 'then', 'also',
      'nevertheless', 'nonetheless', 'alternatively', 'similarly', 'likewise'
    ];
    
    let complexityCount = 0;
    const lowerTranscription = transcription.toLowerCase();
    complexityIndicators.forEach(indicator => {
      const regex = new RegExp(`\\b${indicator}\\b`, 'g');
      const matches = lowerTranscription.match(regex);
      complexityCount += matches ? matches.length : 0;
    });
    
    // Detect topic complexity based on technical/domain-specific terms
    const technicalTerms = [
      'algorithm', 'framework', 'architecture', 'implementation', 'methodology',
      'analysis', 'hypothesis', 'correlation', 'integration', 'optimization',
      'infrastructure', 'protocol', 'specification', 'configuration', 'deployment',
      'distributed', 'consistency', 'consensus', 'microservices', 'scalability'
    ];
    
    let technicalCount = 0;
    technicalTerms.forEach(term => {
      const regex = new RegExp(`\\b${term}\\b`, 'gi');
      const matches = transcription.match(regex);
      technicalCount += matches ? matches.length : 0;
    });
    
    // Detect if content has multiple sections or topics
    const sectionIndicators = ['first', 'second', 'third', 'next', 'then', 'finally', 'additionally', 'furthermore'];
    let sectionCount = 0;
    sectionIndicators.forEach(indicator => {
      if (lowerTranscription.includes(indicator)) sectionCount++;
    });
    
    // Calculate topic density (topics per 100 words)
    const topicDensity = (complexityCount + technicalCount) / (wordCount / 100);
    
    // Base calculation with dynamic adjustment - NO LIMITS
    let wordsPerSlide;
    if (topicDensity > 5 || technicalCount > 10) {
      wordsPerSlide = 50; // Very complex: many slides for clarity
    } else if (topicDensity > 3 || technicalCount > 5) {
      wordsPerSlide = 70; // Complex: more slides
    } else if (topicDensity > 1 || technicalCount > 2) {
      wordsPerSlide = 90; // Moderate complexity
    } else {
      wordsPerSlide = 110; // Simple content
    }
    
    let baseSlideCount = Math.ceil(wordCount / wordsPerSlide);
    
    // Add slides for detected sections
    if (sectionCount > 3) {
      baseSlideCount = Math.max(baseSlideCount, sectionCount + 2); // +2 for intro and conclusion
    }
    
    // Adjust for complexity (more complex content needs more slides)
    const complexityFactor = 1 + (topicDensity * 0.08);
    let suggestedSlideCount = Math.round(baseSlideCount * complexityFactor);
    
    // Professional presentations need adequate slides
    // MINIMUM 5 slides for any meaningful content
    const absoluteMinimum = wordCount < 30 ? 3 : 5;
    
    // For very complex topics, ensure adequate coverage
    if (technicalCount > 8 || topicDensity > 4) {
      suggestedSlideCount = Math.max(suggestedSlideCount, Math.ceil(wordCount / 40));
    }
    
    // Ensure we never suggest too few slides for professional quality
    if (wordCount > 100 && suggestedSlideCount < 5) {
      suggestedSlideCount = Math.max(5, Math.ceil(wordCount / 50));
    }
    
    // No maximum limit - let the content determine the slide count
    suggestedSlideCount = Math.max(absoluteMinimum, suggestedSlideCount);
    
    console.log(`Slide count suggestion: ${wordCount} words, ${sentences} sentences, ${complexityCount} complexity indicators, ${technicalCount} technical terms, ${sectionCount} sections, ${topicDensity.toFixed(2)} topic density -> ${suggestedSlideCount} slides (no limit applied)`);
    
    return suggestedSlideCount;
  }

  buildSlideGenerationPrompt(transcription, slideCount, preferences = {}) {
    // Build customized prompt based on preferences
    const theme = preferences.tone || preferences.theme || 'professional';
    const backgroundColor = preferences.backgroundColor || '';
    const includeImages = preferences.includeImages !== false;
    const additionalNotes = preferences.additionalNotes || '';
    const slideStyle = preferences.slideStyle || '';
    const audienceType = preferences.audienceType || '';
    const presentationPurpose = preferences.purpose || '';
    
    let styleInstructions = '';
    let criticalRequirements = [];
    
    if (backgroundColor) {
      styleInstructions += `\n- Background style: ${backgroundColor}`;
      criticalRequirements.push(`Use ${backgroundColor} as the background color/theme for all slides`);
    }
    if (theme) {
      const themeDescriptions = {
        'professional': 'Use professional, business-appropriate language and formal structure',
        'casual': 'Use conversational, friendly language while maintaining clarity',
        'creative': 'Use creative, engaging language with storytelling elements',
        'academic': 'Use scholarly language with citations and detailed explanations',
        'educational': 'Use clear, instructional language with examples and definitions',
        'persuasive': 'Use compelling language focused on convincing the audience'
      };
      styleInstructions += `\n- Theme: ${themeDescriptions[theme] || theme}`;
      criticalRequirements.push(`Apply ${theme} tone throughout all content`);
    }
    if (slideStyle) {
      styleInstructions += `\n- Slide style preference: ${slideStyle}`;
      criticalRequirements.push(`Format slides in ${slideStyle} style`);
    }
    if (audienceType) {
      styleInstructions += `\n- Target audience: ${audienceType}`;
      criticalRequirements.push(`Tailor content for ${audienceType} audience`);
    }
    if (presentationPurpose) {
      styleInstructions += `\n- Presentation purpose: ${presentationPurpose}`;
      criticalRequirements.push(`Optimize content for ${presentationPurpose}`);
    }
    if (additionalNotes) {
      styleInstructions += `\n- CRITICAL USER REQUIREMENTS: ${additionalNotes}`;
      criticalRequirements.push(additionalNotes);
    }
    
    const criticalReqString = criticalRequirements.length > 0 
      ? `\n\nCRITICAL REQUIREMENTS (MUST FOLLOW):\n${criticalRequirements.map((req, i) => `${i + 1}. ${req}`).join('\n')}`
      : '';
    
    return `You are a world-class presentation designer creating McKinsey/BCG-quality slides. Your presentations must be 10/10 professional quality - the kind executives pay $50,000 for.

CRITICAL INSTRUCTION: You MUST generate a COMPLETE presentation with AT LEAST ${Math.max(slideCount, 5)} slides. Never generate just 2-3 slides - that would be unprofessional and incomplete.

TRANSCRIPTION TO TRANSFORM INTO PROFESSIONAL SLIDES:
"""
${transcription}
"""

USER REQUIREMENTS (MANDATORY):${styleInstructions}
${criticalReqString}

YOUR TASK - CREATE A 10/10 PROFESSIONAL PRESENTATION, be brutally honest in your assessment of the quality!:

STEP 1 - DEEP CONTENT ANALYSIS:
Carefully analyze EVERY detail in the transcription:
- What is being discussed? (main topic, subtopics, examples)
- What specific points, data, or examples are mentioned?
- What is the logical flow of ideas?
- What are the key takeaways?
- What supporting details can become slide content?

STEP 2 - PROFESSIONAL SLIDE PLANNING:
Plan AT LEAST ${Math.max(slideCount, 5)} slides (MORE if needed for completeness):
1. Title Slide - Professional title that captures the essence
2. Executive Problem Statement/Introduction - What Problem Is being Addressed and Why It Matters?
3-${Math.max(slideCount-2, 8)}. Main Content Slides - One focused topic per slide
${Math.max(slideCount-1, 9)}. Key Takeaways/Summary
${Math.max(slideCount, 10)}. Next Steps/Call to Action

IMPORTANT: If the content has multiple topics, create MORE slides. Professional presentations have:
- One main idea per slide
- 3-5 detailed bullet points per slide
- Comprehensive speaker notes
- Logical flow and transitions

STEP 3 - PROFESSIONAL CONTENT GENERATION:
For EACH slide, create McKinsey-quality content:
- Title: Specific, impactful, and professional
- Bullets: Detailed, data-rich, and actionable (15-30 words each)
- Speaker Notes: Comprehensive script (150-250 words) that a professional presenter would use

ABSOLUTE REQUIREMENTS:
✓ MINIMUM ${Math.max(slideCount, 5)} slides (generate MORE for complex topics)
✓ NEVER generate just an outline - generate COMPLETE slide content
✓ Every bullet point must be substantial (15-30 words) with specific details
✓ Speaker notes must be presentation-ready scripts (150-250 words)
✓ Extract ACTUAL content from the transcription, not generic filler
✓ Professional language appropriate for C-suite audiences

DYNAMIC CONTENT REQUIREMENTS (ADAPT TO IDENTIFIED TOPIC):

For EACH SLIDE, ensure content matches the topic domain:

TECHNICAL/ENGINEERING TOPICS:
- Include specific technologies, frameworks, and tools mentioned
- Add implementation details, code concepts, or architecture decisions
- Use technical metrics (latency, throughput, complexity, performance)
- Reference best practices, design patterns, or methodologies

BUSINESS/FINANCE TOPICS:
- Focus on financial metrics, KPIs, and ROI calculations
- Include market analysis, competitive positioning, growth strategies
- Add specific numbers, percentages, and time frames
- Reference stakeholders, departments, or business units

EDUCATIONAL/TRAINING TOPICS:
- Structure content progressively from basics to advanced
- Include clear definitions, examples, and applications
- Add learning objectives and key takeaways
- Reference prerequisites, exercises, or practical applications

RESEARCH/ACADEMIC TOPICS:
- Present hypothesis, methodology, and findings clearly
- Include data analysis, statistical significance, limitations
- Add citations, references, or related work
- Discuss implications and future research directions

PRODUCT/MARKETING TOPICS:
- Highlight unique features, benefits, and use cases
- Include customer testimonials, case studies, success metrics
- Add competitive advantages and market positioning
- Reference target audience, pricing, or go-to-market strategy

PERSONAL/STORYTELLING TOPICS:
- Create emotional connection and narrative flow
- Include specific anecdotes, challenges, and victories
- Add lessons learned and practical wisdom
- Build to meaningful conclusion or call to action

BULLET POINT REQUIREMENTS (Topic-Specific):
- Each bullet must be DIRECTLY EXTRACTED or DERIVED from the transcription
- Adapt language style to match the domain (technical, business, casual, academic)
- Include domain-specific terminology and concepts
- Ensure 10-25 words per bullet with concrete, topic-relevant details
- NO GENERIC FILLER - every point must add value specific to the identified topic

SPEAKER NOTES (Contextual Depth):
- 100-200 words that expand on the topic-specific content
- Include relevant background for the identified domain
- Add examples and elaborations mentioned in the transcription
- Provide smooth transitions that maintain topic coherence
- Guide emphasis based on what matters most for this specific topic

SLIDE STRUCTURE (Topic-Driven):
- Title: Reflects the specific aspect of the main topic being discussed
- Opening: Establishes context relevant to the identified domain
- Body: Organized according to the natural structure of the topic
- Conclusion: Provides domain-appropriate next steps or takeaways
- Flow: Maintains narrative coherence specific to the topic type

Slide Design:
- Use visuals, charts, or diagrams relevant to the topic (e.g., technical diagrams for engineering, graphs for business data)
- Incorporate domain-appropriate icons or imagery
- Ensure color schemes and fonts align with the professional tone of the topic
- Maintain readability and clarity, especially for complex information
- Use slide layouts that best showcase the type of content (e.g., comparison slides for pros/cons, process slides for workflows)
- Integrate branding elements if specified in preferences
- Optimize for both in-person and virtual presentations
- Ensure accessibility standards are met (e.g., color contrast, font size)
- Maintain consistency across all slides in terms of design and formatting
- Adapt slide transitions and animations to suit the presentation context (e.g., subtle for professional, dynamic for creative)
- ensuree enterprise grade design 10/10, be brutally honest in your assessment of the quality!
- get createive with the slide design, we are not restrictted to powerpoint/google slides style, think outside the box!

QUALITY CHECKLIST:
✓ Does each bullet point provide specific, actionable information?
✓ Are concrete examples, numbers, or methodologies included where available?
✓ Do speaker notes add substantial value beyond just reading the bullets?
✓ Would someone unfamiliar with the topic gain deep understanding from these slides?
✓ Is the content impactful enough to drive decision-making or action?

Priority: DEPTH and SUBSTANCE over superficial coverage. Better to have fewer slides with rich content than many slides with shallow points.

MANDATORY JSON OUTPUT FORMAT - GENERATE COMPLETE SLIDES, NOT AN OUTLINE:
{
  "title": "Professional Presentation Title (e.g., 'Digital Transformation Strategy 2025')",
  "slides": [
    {
      "id": "slide-1",
      "slideNumber": 1,
      "title": "Professional Slide Title (NOT 'Introduction' - be specific!)",
      "content": [
        "First detailed bullet point with specific information extracted from the transcription (15-30 words)",
        "Second comprehensive point including data, metrics, or examples mentioned in the audio (15-30 words)",
        "Third actionable insight or key finding that provides real value to the audience (15-30 words)",
        "Fourth specific detail that supports the slide's main message using professional language (15-30 words)"
      ],
      "speakerNotes": "Professional speaker script (150-250 words): Start with a strong opening that captures attention. Elaborate on each bullet point with additional context, examples, and data from the transcription. For instance, when discussing the first point, explain the background and significance. Add specific anecdotes or case studies mentioned in the audio. Include smooth transitions like 'Building on this foundation, let's examine...' to connect to the next slide. End with a clear bridge to the following content. This should be a complete script that a professional presenter could read verbatim to deliver a compelling presentation.",
      "layout": "content"
    },
    // GENERATE AT LEAST ${Math.max(slideCount, 5)} COMPLETE SLIDES - NOT JUST 2-3!
  ],
  "totalSlides": <actual number generated, MINIMUM ${Math.max(slideCount, 5)}>,
  "theme": "${theme}"
}

LAYOUT OPTIONS:
- "title" for introduction slides
- "content" for main content slides  
- "conclusion" for final slides

Ensure the presentation flows logically and captures the key insights from the transcription. Generate exactly what was requested in valid JSON format.`;
  }

  parseSlideContent(generatedContent) {
    try {
      // Extract JSON from the response (handle potential markdown formatting)
      const jsonMatch = generatedContent.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in generated content');
      }
      
      const presentation = JSON.parse(jsonMatch[0]);
      
      // Ensure all required fields are present
      if (!presentation.title || !presentation.slides || !Array.isArray(presentation.slides)) {
        throw new Error('Invalid presentation structure');
      }

      // Log topic analysis if present
      if (presentation.topicAnalysis) {
        console.log('Topic Analysis:', {
          mainTopic: presentation.topicAnalysis.mainTopic,
          topicType: presentation.topicAnalysis.topicType,
          themes: presentation.topicAnalysis.keyThemes?.length || 0,
          structure: presentation.topicAnalysis.narrativeStructure
        });
      }

      // Validate and clean up slide data
      presentation.slides = presentation.slides.map((slide, index) => ({
        id: slide.id || `slide-${index + 1}`,
        slideNumber: slide.slideNumber || index + 1,
        title: slide.title || `Slide ${index + 1}`,
        content: Array.isArray(slide.content) ? slide.content : [slide.content || ''],
        speakerNotes: slide.speakerNotes || '',
        layout: slide.layout || 'content',
        slideType: slide.slideType || 'content',
        backgroundColor: slide.backgroundColor || presentation.stylePreferences?.backgroundColor || null
      }));

      presentation.totalSlides = presentation.slides.length;
      
      // Preserve style preferences and topic analysis
      if (presentation.stylePreferences || presentation.topicAnalysis) {
        presentation.metadata = {
          ...presentation.stylePreferences,
          topicAnalysis: presentation.topicAnalysis
        };
      }
      
      return presentation;
      
    } catch (error) {
      console.error('Error parsing slide content:', error);
      throw new Error('Failed to parse generated slide content');
    }
  }

  validatePresentation(presentation, suggestedSlideCount) {
    const errors = [];
    
    if (!presentation.title || presentation.title.trim().length < 3) {
      errors.push('Presentation title is missing or too short');
    }
    
    // Professional quality requires minimum slides
    const absoluteMinimum = 5; // Professional presentations need at least 5 slides
    
    if (!presentation.slides || presentation.slides.length < absoluteMinimum) {
      errors.push(`Professional presentation must have at least ${absoluteMinimum} slides for quality. AI generated only ${presentation.slides?.length || 0} slides.`);
      console.error(`\n⚠️  QUALITY ISSUE: Only ${presentation.slides?.length || 0} slides generated when minimum ${absoluteMinimum} required for professional quality`);
    }
    
    // Log the difference but don't enforce it as an error
    if (presentation.slides) {
      const actualCount = presentation.slides.length;
      const difference = Math.abs(actualCount - suggestedSlideCount);
      const percentDiff = (difference / suggestedSlideCount * 100).toFixed(1);
      
      console.log(`AI generated ${actualCount} slides (suggested: ${suggestedSlideCount}, difference: ${percentDiff}%)`);
      
      // Only warn if drastically different (more than 50% difference)
      if (percentDiff > 50) {
        console.log(`Note: Slide count differs significantly from suggestion. AI determined ${actualCount} slides are optimal for this content.`);
      }
    }
    
    presentation.slides.forEach((slide, index) => {
      if (!slide.title || slide.title.trim().length < 2) {
        errors.push(`Slide ${index + 1} is missing a title`);
      }
      
      if (!slide.content || slide.content.length === 0) {
        errors.push(`Slide ${index + 1} has no content`);
      } else {
        // Check content quality
        const hasShallowContent = slide.content.some(bullet => 
          bullet.length < 10 || 
          bullet.split(' ').length < 3
        );
        if (hasShallowContent) {
          console.warn(`Slide ${index + 1} may have superficial bullet points. Encouraging more detailed content.`);
        }
      }
      
      if (!slide.speakerNotes || slide.speakerNotes.trim().length < 50) {
        errors.push(`Slide ${index + 1} has insufficient speaker notes (minimum 50 characters for meaningful content)`);
      } else if (slide.speakerNotes.trim().length < 200) {
        console.log(`Slide ${index + 1} speaker notes are brief (${slide.speakerNotes.trim().length} chars). Consider adding more context.`);
      }
    });
    
    if (errors.length > 0) {
      throw new Error(`Presentation validation failed: ${errors.join('; ')}`);
    }
    
    return true;
  }

  // Helper method for testing with mock data
  async generateMockSlides(transcription, slideCount = 5) {
    // Base slide templates
    const baseSlides = [
      {
        title: "Introduction: AI in Software Development",
        content: [
          "AI is transforming how we write code",
          "Increased productivity and reduced errors",
          "New paradigms for developer workflows"
        ],
        speakerNotes: "Welcome everyone. Today we're exploring how artificial intelligence is revolutionizing software development. We'll see how AI tools are not just changing what we build, but fundamentally transforming how we approach coding itself.",
        layout: "title"
      },
      {
        title: "Current AI Development Tools",
        content: [
          "Code completion and generation",
          "Automated testing and debugging",
          "Documentation and code review assistance"
        ],
        speakerNotes: "Let's start by looking at the current landscape. We have sophisticated code completion tools, AI that can write entire functions, automated testing frameworks, and systems that help with code reviews and documentation.",
        layout: "content"
      },
      {
        title: "Benefits and Productivity Gains",
        content: [
          "40-60% faster development cycles",
          "Reduced debugging time",
          "Better code quality and consistency"
        ],
        speakerNotes: "The numbers speak for themselves. Teams using AI development tools report dramatically faster development cycles, spend less time hunting bugs, and produce more consistent, higher-quality code.",
        layout: "content"
      },
      {
        title: "Challenges and Considerations",
        content: [
          "Code security and review requirements",
          "Developer skill evolution needs",
          "Balance between automation and creativity"
        ],
        speakerNotes: "However, this transformation isn't without challenges. We need robust security reviews, developers must evolve their skills, and we must maintain the creative problem-solving that makes great software.",
        layout: "content"
      },
      {
        title: "The Future of AI-Assisted Development",
        content: [
          "Fully integrated development environments",
          "AI pair programming as standard practice",
          "New roles and responsibilities for developers"
        ],
        speakerNotes: "Looking ahead, we envision development environments where AI is seamlessly integrated, pair programming with AI becomes the norm, and developers take on more strategic, creative roles in software architecture and user experience.",
        layout: "conclusion"
      }
    ];

    // Additional slide templates for larger counts
    const extraSlideTemplates = [
      {
        title: "Implementation Strategies",
        content: [
          "Gradual AI integration approach",
          "Team training and skill development",
          "Tool evaluation and selection"
        ],
        speakerNotes: "When implementing AI development tools, organizations should take a gradual approach, ensuring proper team training and careful tool evaluation.",
        layout: "content"
      },
      {
        title: "Security and Compliance",
        content: [
          "Code review and validation processes",
          "Data privacy considerations",
          "Regulatory compliance requirements"
        ],
        speakerNotes: "Security remains paramount when using AI tools. Organizations must maintain robust review processes and ensure compliance with relevant regulations.",
        layout: "content"
      },
      {
        title: "Measuring Success",
        content: [
          "Development velocity metrics",
          "Code quality improvements",
          "Developer satisfaction surveys"
        ],
        speakerNotes: "Success with AI development tools should be measured through multiple metrics including velocity, quality, and developer satisfaction.",
        layout: "content"
      },
      {
        title: "Industry Case Studies",
        content: [
          "Large enterprise implementations",
          "Startup adoption patterns",
          "Open source project benefits"
        ],
        speakerNotes: "Real-world case studies demonstrate the transformative impact of AI development tools across different organization types and sizes.",
        layout: "content"
      },
      {
        title: "Conclusion and Next Steps",
        content: [
          "Action items for implementation",
          "Resources for further learning",
          "Community and support networks"
        ],
        speakerNotes: "In conclusion, AI development tools represent a significant opportunity. Here are the key next steps for organizations looking to adopt these technologies.",
        layout: "conclusion"
      }
    ];

    // Generate slides up to the requested count
    const slides = [];
    const allSlideTemplates = [...baseSlides, ...extraSlideTemplates];
    
    for (let i = 0; i < slideCount; i++) {
      const template = allSlideTemplates[i % allSlideTemplates.length];
      slides.push({
        id: `slide-${i + 1}`,
        slideNumber: i + 1,
        title: template.title,
        content: template.content,
        speakerNotes: template.speakerNotes,
        layout: template.layout
      });
    }

    return {
      success: true,
      presentation: {
        title: "AI-Powered Development: The Future of Coding",
        slides: slides,
        totalSlides: slideCount,
        generatedAt: new Date().toISOString()
      }
    };
  }
}

module.exports = SlideGeneratorService;