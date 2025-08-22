# 🤝 Contributing to Voice-to-Slide Generator

First off, thank you for considering contributing to Voice-to-Slide Generator! It's people like you that make this tool better for everyone.

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Workflow](#development-workflow)
4. [How to Contribute](#how-to-contribute)
5. [Style Guidelines](#style-guidelines)
6. [Testing](#testing)
7. [Documentation](#documentation)
8. [Community](#community)

## Code of Conduct

### Our Pledge

We pledge to make participation in our project a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity, level of experience, nationality, personal appearance, race, religion, or sexual identity.

### Our Standards

**Examples of positive behavior:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Examples of unacceptable behavior:**
- Trolling, insulting/derogatory comments, and personal attacks
- Public or private harassment
- Publishing others' private information without permission
- Other conduct which could reasonably be considered inappropriate

## Getting Started

### Prerequisites

Before you begin, ensure you have:
- Node.js 18+ and npm 8+
- Git
- A GitHub account
- Your favorite code editor (we recommend VS Code)

### Fork and Clone

```bash
# Fork the repository on GitHub
# Then clone your fork
git clone https://github.com/YOUR_USERNAME/v2s-generator.git
cd v2s-generator

# Add upstream remote
git remote add upstream https://github.com/original/v2s-generator.git

# Verify remotes
git remote -v
```

### Environment Setup

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env.development

# Add your API keys
# OPENAI_API_KEY=your_key
# ANTHROPIC_API_KEY=your_key

# Start development servers
npm run dev
```

## Development Workflow

```mermaid
graph LR
    A[Fork & Clone] --> B[Create Branch]
    B --> C[Make Changes]
    C --> D[Test Locally]
    D --> E[Commit Changes]
    E --> F[Push to Fork]
    F --> G[Create PR]
    G --> H[Code Review]
    H --> I{Approved?}
    I -->|Yes| J[Merge]
    I -->|No| C
```

### Branch Naming Convention

```bash
# Feature branches
feature/add-export-pptx
feature/voice-enhancement

# Bug fixes
fix/pdf-export-colors
fix/memory-leak-audio

# Documentation
docs/api-examples
docs/deployment-guide

# Performance
perf/optimize-transcription
perf/reduce-bundle-size

# Refactoring
refactor/modularize-components
refactor/typescript-migration
```

### Commit Message Format

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```bash
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Adding or modifying tests
- `chore`: Maintenance tasks
- `ci`: CI/CD changes

**Examples:**

```bash
feat(audio): add support for OGG format

- Added OGG mime type to accepted formats
- Updated audio processor to handle OGG files
- Added tests for OGG processing

Closes #123
```

```bash
fix(pdf): correct dark background rendering

Fixed issue where PDF exports had white backgrounds
instead of dark gradients matching the viewer.

Fixes #456
```

## How to Contribute

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

```markdown
## Bug Description
Clear and concise description of the bug

## Steps to Reproduce
1. Go to '...'
2. Click on '...'
3. Scroll down to '...'
4. See error

## Expected Behavior
What you expected to happen

## Actual Behavior
What actually happened

## Screenshots
If applicable, add screenshots

## Environment
- OS: [e.g., Windows 11]
- Browser: [e.g., Chrome 120]
- Node Version: [e.g., 18.17.0]
- Project Version: [e.g., 1.0.0]

## Additional Context
Any other context about the problem
```

### Suggesting Enhancements

```markdown
## Feature Description
Clear description of the feature

## Use Case
Why is this feature needed?

## Proposed Solution
How you think it should work

## Alternatives Considered
Other solutions you've thought about

## Additional Context
Mockups, examples, etc.
```

### Pull Request Process

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Write clean, documented code
   - Follow style guidelines
   - Add tests for new features
   - Update documentation

3. **Test thoroughly**
   ```bash
   # Run all tests
   npm test
   
   # Run specific tests
   npm run test:unit
   npm run test:integration
   npm run test:e2e
   
   # Check linting
   npm run lint
   
   # Check types
   npm run type-check
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add amazing feature"
   ```

5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request**
   - Go to GitHub and create a PR
   - Fill out the PR template
   - Link related issues
   - Request reviews

### Pull Request Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix (non-breaking change)
- [ ] New feature (non-breaking change)
- [ ] Breaking change (fix or feature that breaks existing functionality)
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed

## Checklist
- [ ] My code follows the style guidelines
- [ ] I have performed a self-review
- [ ] I have commented my code where necessary
- [ ] I have updated the documentation
- [ ] My changes generate no new warnings
- [ ] I have added tests that prove my fix/feature works
- [ ] New and existing unit tests pass locally
- [ ] Any dependent changes have been merged

## Screenshots (if applicable)
[Add screenshots here]

## Related Issues
Closes #(issue number)
```

## Style Guidelines

### JavaScript/TypeScript

```typescript
// ✅ Good
export function calculateSlideCount(
  transcription: string,
  wordsPerSlide: number = 150
): number {
  const wordCount = transcription.split(' ').length;
  return Math.ceil(wordCount / wordsPerSlide);
}

// ❌ Bad
export function calc(t, w = 150) {
  return Math.ceil(t.split(' ').length / w);
}
```

### React Components

```tsx
// ✅ Good - Functional component with proper typing
interface SlideViewerProps {
  slides: Slide[];
  currentSlide: number;
  onSlideChange: (index: number) => void;
}

export const SlideViewer: React.FC<SlideViewerProps> = ({
  slides,
  currentSlide,
  onSlideChange
}) => {
  // Component logic
  return (
    <div className="slide-viewer">
      {/* JSX */}
    </div>
  );
};

// ❌ Bad - No typing, inconsistent naming
export default function slide_viewer(props) {
  return <div>{/* ... */}</div>;
}
```

### CSS/Tailwind

```css
/* ✅ Good - Semantic class names */
.slide-container {
  @apply bg-gradient-to-br from-purple-600 to-pink-600;
  @apply rounded-lg shadow-xl p-8;
}

/* ❌ Bad - Non-semantic names */
.div1 {
  background: purple;
  padding: 32px;
}
```

### File Structure

```
✅ Good Structure:
src/
├── components/
│   ├── SlideViewer/
│   │   ├── SlideViewer.tsx
│   │   ├── SlideViewer.test.tsx
│   │   ├── SlideViewer.module.css
│   │   └── index.ts
│   └── AudioRecorder/
│       └── ...
├── hooks/
│   ├── useAudioRecorder.ts
│   └── useSlideGenerator.ts
├── services/
│   ├── api/
│   └── transcription/
└── utils/
    ├── audio.ts
    └── export.ts

❌ Bad Structure:
src/
├── SlideViewer.tsx
├── slideviewer.css
├── SlideViewerTest.js
├── audio-recorder.jsx
└── Utils.ts
```

## Testing

### Test Structure

```typescript
describe('SlideGenerator', () => {
  describe('generateSlides', () => {
    it('should generate correct number of slides', async () => {
      // Arrange
      const transcription = 'Test transcription...';
      const expectedSlides = 5;
      
      // Act
      const result = await generateSlides(transcription);
      
      // Assert
      expect(result.slides).toHaveLength(expectedSlides);
    });

    it('should handle empty transcription', async () => {
      // Arrange
      const transcription = '';
      
      // Act & Assert
      await expect(generateSlides(transcription))
        .rejects
        .toThrow('Transcription cannot be empty');
    });
  });
});
```

### Testing Guidelines

1. **Unit Tests**: Test individual functions and components
2. **Integration Tests**: Test component interactions
3. **E2E Tests**: Test complete user workflows
4. **Performance Tests**: Ensure performance targets are met

### Coverage Requirements

- Minimum 80% code coverage
- 100% coverage for critical paths
- All new features must include tests

## Documentation

### Code Documentation

```typescript
/**
 * Generates presentation slides from transcribed text
 * 
 * @param transcription - The transcribed text from audio
 * @param options - Configuration options
 * @param options.maxSlides - Maximum number of slides to generate
 * @param options.theme - Visual theme for slides
 * @returns Promise<Presentation> - Generated presentation object
 * @throws {Error} If transcription is empty or invalid
 * 
 * @example
 * const presentation = await generateSlides(
 *   "Hello world...",
 *   { maxSlides: 10, theme: 'ocean' }
 * );
 */
export async function generateSlides(
  transcription: string,
  options?: SlideOptions
): Promise<Presentation> {
  // Implementation
}
```

### README Updates

When adding new features, update relevant README sections:
- Features list
- API documentation
- Usage examples
- Configuration options

## Review Process

### Code Review Checklist

- [ ] Code follows project style guide
- [ ] No commented-out code
- [ ] No console.logs in production code
- [ ] Proper error handling
- [ ] Security considerations addressed
- [ ] Performance impact assessed
- [ ] Tests are comprehensive
- [ ] Documentation is updated

### Review Etiquette

**As a reviewer:**
- Be constructive and respectful
- Explain the "why" behind suggestions
- Approve PRs promptly or communicate delays
- Use suggestions for minor changes

**As a contributor:**
- Respond to feedback professionally
- Ask questions if unclear
- Make requested changes promptly
- Thank reviewers for their time

## Release Process

```mermaid
graph TD
    A[Feature Branch] --> B[Pull Request]
    B --> C[Code Review]
    C --> D[Tests Pass]
    D --> E[Merge to Main]
    E --> F[CI/CD Pipeline]
    F --> G[Deploy to Staging]
    G --> H[QA Testing]
    H --> I{Approved?}
    I -->|Yes| J[Tag Release]
    I -->|No| K[Fix Issues]
    K --> H
    J --> L[Deploy to Production]
    L --> M[Monitor]
```

### Version Numbering

We follow [Semantic Versioning](https://semver.org/):

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes

Example: `v2.1.3`

## Community

### Getting Help

- 📖 [Documentation](https://docs.v2s-generator.com)
- 💬 [Discord Server](https://discord.gg/v2s-generator)
- 🐛 [Issue Tracker](https://github.com/v2s-generator/issues)
- 📧 [Email Support](mailto:support@v2s-generator.com)

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General discussions and questions
- **Discord**: Real-time chat and community support
- **Twitter**: [@v2s_generator](https://twitter.com/v2s_generator) for updates

## Recognition

### Contributors

We recognize all contributors in our README. Contributions include:
- Code
- Documentation
- Design
- Testing
- Bug reports
- Ideas
- Community support

### Hall of Fame

Top contributors are featured in our Hall of Fame and receive:
- Special Discord role
- Early access to features
- Invitation to maintainer meetings
- Certificate of appreciation

## Legal

By contributing, you agree that your contributions will be licensed under the MIT License.

### Developer Certificate of Origin

By making a contribution, you certify that:

1. The contribution was created by you and you have the right to submit it
2. The contribution is licensed under the project's open source license
3. You understand the contribution will be public and may be redistributed

---

## Thank You! 🙏

Your contributions make Voice-to-Slide Generator better for everyone. We appreciate your time and effort in helping improve this project.

Happy coding! 🚀