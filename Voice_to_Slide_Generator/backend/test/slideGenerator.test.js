/**
 * Unit Tests for SlideGeneratorService
 * Tests slide generation using Claude AI
 */

const SlideGeneratorService = require('../services/slideGenerator');

// Mock Anthropic SDK
jest.mock('@anthropic-ai/sdk');

describe('SlideGeneratorService', () => {
    let slideGenerator;
    let mockAnthropic;

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Mock Anthropic SDK
        mockAnthropic = {
            messages: {
                create: jest.fn()
            }
        };
        
        require('@anthropic-ai/sdk').mockImplementation(() => mockAnthropic);
        
        slideGenerator = new SlideGeneratorService();
    });

    describe('Constructor and Initialization', () => {
        test('should initialize correctly', () => {
            expect(slideGenerator).toBeDefined();
            expect(slideGenerator.anthropic).toBeDefined();
        });

        test('should have required methods', () => {
            expect(typeof slideGenerator.generateSlides).toBe('function');
            expect(typeof slideGenerator.buildSlideGenerationPrompt).toBe('function');
            expect(typeof slideGenerator.parseSlideContent).toBe('function');
            expect(typeof slideGenerator.validatePresentation).toBe('function');
        });
    });

    describe('generateSlides', () => {
        const sampleTranscription = "Welcome to our presentation about artificial intelligence. AI is transforming how we work and live. Machine learning algorithms can process vast amounts of data. Deep learning networks mimic human brain functions. The future of AI includes autonomous vehicles, smart cities, and personalized medicine.";

        test('should generate slides successfully', async () => {
            const mockResponse = {
                content: [{
                    text: JSON.stringify({
                        title: "Artificial Intelligence Revolution",
                        slides: [
                            {
                                title: "Welcome to AI",
                                content: ["Introduction to artificial intelligence", "Transforming work and life"],
                                speakerNotes: "Welcome everyone to our presentation about artificial intelligence and its impact on society."
                            },
                            {
                                title: "Machine Learning",
                                content: ["Algorithms process vast data", "Pattern recognition capabilities"],
                                speakerNotes: "Machine learning algorithms are the foundation of modern AI systems."
                            },
                            {
                                title: "Deep Learning",
                                content: ["Neural networks", "Mimics brain functions"],
                                speakerNotes: "Deep learning networks use multiple layers to process complex information."
                            },
                            {
                                title: "AI Applications",
                                content: ["Autonomous vehicles", "Smart cities", "Personalized medicine"],
                                speakerNotes: "The future applications of AI span across many industries and sectors."
                            },
                            {
                                title: "Conclusion",
                                content: ["AI is the future", "Transformative technology"],
                                speakerNotes: "In conclusion, AI represents one of the most significant technological advances."
                            }
                        ]
                    })
                }]
            };

            mockAnthropic.messages.create.mockResolvedValue(mockResponse);

            const result = await slideGenerator.generateSlides(sampleTranscription, 5);

            expect(result.success).toBe(true);
            expect(result.presentation).toBeDefined();
            expect(result.presentation.title).toBe("Artificial Intelligence Revolution");
            expect(result.presentation.slides).toHaveLength(5);
            expect(result.presentation.generatedAt).toBeDefined();
        });

        test('should handle API errors gracefully', async () => {
            mockAnthropic.messages.create.mockRejectedValue(new Error('API rate limit exceeded'));

            const result = await slideGenerator.generateSlides(sampleTranscription);

            expect(result.success).toBe(false);
            expect(result.error).toBe('GENERATION_FAILED');
            expect(result.retryable).toBe(true);
        });

        test('should handle malformed API responses', async () => {
            const mockResponse = {
                content: [{
                    text: "Invalid JSON content that cannot be parsed"
                }]
            };

            mockAnthropic.messages.create.mockResolvedValue(mockResponse);

            const result = await slideGenerator.generateSlides(sampleTranscription);

            expect(result.success).toBe(false);
            expect(result.error).toBe('GENERATION_FAILED');
        });

        test('should validate minimum slide count', async () => {
            const mockResponse = {
                content: [{
                    text: JSON.stringify({
                        title: "Short Presentation",
                        slides: [
                            {
                                title: "Only Slide",
                                content: ["Not enough content"],
                                speakerNotes: "This presentation is too short."
                            }
                        ]
                    })
                }]
            };

            mockAnthropic.messages.create.mockResolvedValue(mockResponse);

            const result = await slideGenerator.generateSlides(sampleTranscription, 5);

            expect(result.success).toBe(false);
            expect(result.error).toBe('GENERATION_FAILED');
        });
    });

    describe('buildSlideGenerationPrompt', () => {
        test('should build proper prompt structure', () => {
            const transcription = "Sample transcription text";
            const slideCount = 5;

            const prompt = slideGenerator.buildSlideGenerationPrompt(transcription, slideCount);

            expect(prompt).toContain(transcription);
            expect(prompt).toContain(slideCount.toString());
            expect(prompt).toContain('JSON');
            expect(prompt).toContain('slides');
            expect(prompt).toContain('speakerNotes');
        });

        test('should include validation requirements', () => {
            const prompt = slideGenerator.buildSlideGenerationPrompt("test", 3);

            expect(prompt).toContain('title');
            expect(prompt).toContain('content');
            expect(prompt).toContain('speakerNotes');
        });
    });

    describe('parseSlideContent', () => {
        test('should parse valid JSON content', () => {
            const validJSON = JSON.stringify({
                title: "Test Presentation",
                slides: [
                    {
                        title: "Slide 1",
                        content: ["Point 1", "Point 2"],
                        speakerNotes: "Speaker notes for slide 1"
                    }
                ]
            });

            const result = slideGenerator.parseSlideContent(`Here is the presentation:\n\`\`\`json\n${validJSON}\n\`\`\``);

            expect(result.title).toBe("Test Presentation");
            expect(result.slides).toHaveLength(1);
            expect(result.slides[0].title).toBe("Slide 1");
        });

        test('should handle missing JSON markers', () => {
            const noJsonContent = "This is just plain text without any JSON";

            expect(() => {
                slideGenerator.parseSlideContent(noJsonContent);
            }).toThrow('Failed to parse generated slide content');
        });

        test('should handle malformed JSON', () => {
            const invalidContent = "```json\n{ invalid json }\n```";

            expect(() => {
                slideGenerator.parseSlideContent(invalidContent);
            }).toThrow();
        });
    });

    describe('validatePresentation', () => {
        test('should validate correct presentation structure', () => {
            const validPresentation = {
                title: "Valid Presentation Title",
                slides: [
                    {
                        title: "Slide 1",
                        content: ["Point 1", "Point 2"],
                        speakerNotes: "Detailed speaker notes for this slide"
                    },
                    {
                        title: "Slide 2", 
                        content: ["Another point"],
                        speakerNotes: "More detailed speaker notes"
                    }
                ]
            };

            expect(() => {
                slideGenerator.validatePresentation(validPresentation, 2);
            }).not.toThrow();
        });

        test('should reject presentation with short title', () => {
            const invalidPresentation = {
                title: "Hi",
                slides: [
                    {
                        title: "Slide 1",
                        content: ["Content"],
                        speakerNotes: "Valid speaker notes"
                    }
                ]
            };

            expect(() => {
                slideGenerator.validatePresentation(invalidPresentation, 1);
            }).toThrow('Presentation title is missing or too short');
        });

        test('should reject presentation with insufficient slides', () => {
            const invalidPresentation = {
                title: "Valid Title",
                slides: [
                    {
                        title: "Only Slide",
                        content: ["Content"],
                        speakerNotes: "Valid speaker notes"
                    }
                ]
            };

            expect(() => {
                slideGenerator.validatePresentation(invalidPresentation, 5);
            }).toThrow('Presentation must have at least 5 slides');
        });

        test('should reject slides with short titles', () => {
            const invalidPresentation = {
                title: "Valid Presentation",
                slides: [
                    {
                        title: "A",
                        content: ["Content"],
                        speakerNotes: "Valid speaker notes"
                    }
                ]
            };

            expect(() => {
                slideGenerator.validatePresentation(invalidPresentation, 1);
            }).toThrow('Slide 1 is missing a title');
        });

        test('should reject slides with no content', () => {
            const invalidPresentation = {
                title: "Valid Presentation",
                slides: [
                    {
                        title: "Valid Title",
                        content: [],
                        speakerNotes: "Valid speaker notes"
                    }
                ]
            };

            expect(() => {
                slideGenerator.validatePresentation(invalidPresentation, 1);
            }).toThrow('Slide 1 has no content');
        });

        test('should reject slides with short speaker notes', () => {
            const invalidPresentation = {
                title: "Valid Presentation",
                slides: [
                    {
                        title: "Valid Title",
                        content: ["Valid content"],
                        speakerNotes: "Short"
                    }
                ]
            };

            expect(() => {
                slideGenerator.validatePresentation(invalidPresentation, 1);
            }).toThrow('Slide 1 has insufficient speaker notes');
        });
    });

    describe('Integration Tests', () => {
        test('should handle complete workflow', async () => {
            const longTranscription = `
                Today I want to talk about renewable energy and its impact on our future.
                Solar power has become increasingly affordable over the past decade.
                Wind energy is now competitive with traditional fossil fuels.
                Battery technology improvements are solving storage challenges.
                Electric vehicles are accelerating the transition to clean energy.
                Government policies are supporting renewable energy adoption.
                The economic benefits include job creation and energy independence.
                Environmental benefits are crucial for climate change mitigation.
                Innovation in renewable technology continues to advance rapidly.
                The future looks bright for sustainable energy solutions.
            `;

            const mockResponse = {
                content: [{
                    text: `Here is your presentation:
\`\`\`json
${JSON.stringify({
    title: "Renewable Energy: Powering Our Future",
    slides: [
        {
            title: "Introduction to Renewable Energy",
            content: ["Sustainable energy solutions", "Impact on our future", "Growing importance globally"],
            speakerNotes: "Welcome everyone to our presentation about renewable energy and its transformative impact on our future energy landscape."
        },
        {
            title: "Solar Power Revolution",
            content: ["Increasingly affordable technology", "Decade of price reductions", "Widespread adoption potential"],
            speakerNotes: "Solar power has undergone a remarkable transformation, becoming one of the most cost-effective energy sources available today."
        },
        {
            title: "Wind Energy Competitiveness",
            content: ["Competitive with fossil fuels", "Advanced turbine technology", "Offshore wind potential"],
            speakerNotes: "Wind energy has reached grid parity with traditional fossil fuels, making it an economically viable option for power generation."
        },
        {
            title: "Battery Technology Advances",
            content: ["Solving storage challenges", "Improved energy density", "Cost reductions"],
            speakerNotes: "Battery technology improvements are addressing one of the key challenges in renewable energy - storage and grid stability."
        },
        {
            title: "The Path Forward",
            content: ["Electric vehicle adoption", "Policy support", "Economic and environmental benefits"],
            speakerNotes: "The convergence of technology, policy, and economic factors is creating an unprecedented opportunity for renewable energy expansion."
        }
    ]
})}
\`\`\``
                }]
            };

            mockAnthropic.messages.create.mockResolvedValue(mockResponse);

            const result = await slideGenerator.generateSlides(longTranscription, 5);

            expect(result.success).toBe(true);
            expect(result.presentation.title).toBe("Renewable Energy: Powering Our Future");
            expect(result.presentation.slides).toHaveLength(5);
            
            // Verify each slide has required structure
            result.presentation.slides.forEach(slide => {
                expect(slide.title).toBeDefined();
                expect(slide.title.length).toBeGreaterThan(1);
                expect(Array.isArray(slide.content)).toBe(true);
                expect(slide.content.length).toBeGreaterThan(0);
                expect(slide.speakerNotes).toBeDefined();
                expect(slide.speakerNotes.length).toBeGreaterThan(10);
            });
        });

        test('should handle API authentication errors', async () => {
            mockAnthropic.messages.create.mockRejectedValue(new Error('Authentication failed'));

            const result = await slideGenerator.generateSlides("test transcription");

            expect(result.success).toBe(false);
            expect(result.error).toBe('GENERATION_FAILED');
            expect(result.message).toContain('Authentication failed');
            expect(result.retryable).toBe(true);
        });
    });
});