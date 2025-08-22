# 🔧 Troubleshooting Guide

## Overview

This guide helps you diagnose and resolve common issues with the Voice-to-Slide Generator. If you can't find a solution here, please check our [GitHub Issues](https://github.com/v2s-generator/issues) or contact support.

## Quick Diagnostics

Run the diagnostic script to check your setup:

```bash
npm run diagnose
```

This will check:
- Node.js version
- Required dependencies
- API key configuration
- Network connectivity
- File permissions
- Port availability

## Common Issues

### Installation Issues

#### **Error: Node version mismatch**

```bash
error: Node version 16.x.x detected, requires >=18.0.0
```

**Solution:**
```bash
# Install Node 18+
nvm install 18
nvm use 18

# Verify
node --version
```

#### **Error: Dependencies installation failed**

```bash
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree
```

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock
rm -rf node_modules package-lock.json

# Reinstall with legacy peer deps
npm install --legacy-peer-deps
```

#### **Error: Permission denied**

```bash
EACCES: permission denied
```

**Solution (Linux/Mac):**
```bash
# Fix npm permissions
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) /usr/local/lib/node_modules

# Or use npx
npx create-next-app
```

**Solution (Windows):**
- Run terminal as Administrator
- Or change npm prefix: `npm config set prefix C:\npm-global`

### Startup Issues

#### **Error: Port already in use**

```bash
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:**

```bash
# Find process using port (Linux/Mac)
lsof -i :3000
kill -9 <PID>

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or use different ports
PORT=3001 npm run dev
```

#### **Error: Environment variables not found**

```bash
Error: Missing required environment variable: OPENAI_API_KEY
```

**Solution:**
```bash
# Create .env file
cp .env.example .env

# Add your API keys
echo "OPENAI_API_KEY=sk-..." >> .env
echo "ANTHROPIC_API_KEY=sk-ant-..." >> .env

# Verify
npm run check-env
```

### API Issues

#### **Error: OpenAI API key invalid**

```json
{
  "error": "Invalid API key provided"
}
```

**Solution:**
1. Verify API key at https://platform.openai.com
2. Check for extra spaces or quotes
3. Ensure billing is active
4. Regenerate key if needed

#### **Error: Rate limit exceeded**

```json
{
  "error": "Rate limit exceeded",
  "retry_after": 60
}
```

**Solution:**
```javascript
// Implement exponential backoff
async function retryWithBackoff(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      const delay = Math.pow(2, i) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
```

#### **Error: Claude API timeout**

```json
{
  "error": "Request timeout",
  "message": "Claude API took too long to respond"
}
```

**Solution:**
- Reduce input size
- Implement streaming responses
- Increase timeout settings:

```javascript
// config/api.js
export const API_CONFIG = {
  claude: {
    timeout: 60000, // Increase to 60 seconds
    maxRetries: 3
  }
};
```

### Audio Processing Issues

#### **Error: Unsupported audio format**

```
Error: File type not supported
```

**Solution:**
```bash
# Install FFmpeg (required for audio processing)

# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt-get install ffmpeg

# Windows
# Download from https://ffmpeg.org/download.html
# Add to PATH
```

#### **Error: Audio file too large**

```
Error: File size exceeds 50MB limit
```

**Solution:**
```javascript
// Compress audio before upload
async function compressAudio(file) {
  const ffmpeg = require('fluent-ffmpeg');
  
  return new Promise((resolve, reject) => {
    ffmpeg(file)
      .audioBitrate('128k')
      .audioChannels(1)
      .audioFrequency(22050)
      .on('end', resolve)
      .on('error', reject)
      .save('compressed.mp3');
  });
}
```

#### **Error: Transcription failed**

```
Error: Could not transcribe audio
```

**Troubleshooting Steps:**
1. Check audio quality (not too quiet/noisy)
2. Verify file isn't corrupted
3. Try different audio format
4. Check Whisper API status

### Frontend Issues

#### **Error: Next.js build failed**

```
Error: Failed to compile
```

**Solution:**
```bash
# Clear Next.js cache
rm -rf .next

# Check for TypeScript errors
npm run type-check

# Fix linting issues
npm run lint:fix

# Rebuild
npm run build
```

#### **Error: Hydration mismatch**

```
Error: Hydration failed because initial UI does not match
```

**Solution:**
```javascript
// Wrap dynamic content
import dynamic from 'next/dynamic';

const DynamicComponent = dynamic(
  () => import('./Component'),
  { ssr: false }
);
```

#### **Error: Module not found**

```
Module not found: Can't resolve '@/components/...'
```

**Solution:**
```javascript
// Check tsconfig.json paths
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/components/*": ["./src/components/*"]
    }
  }
}
```

### PDF Export Issues

#### **Error: PDF has white background instead of dark**

**Solution:**
```javascript
// Ensure jsPDF version supports features
"jspdf": "^2.5.1"

// Clear browser cache
// Try incognito mode
// Check console for errors
```

#### **Error: PDF generation failed**

```
Error: Cannot read properties of undefined
```

**Solution:**
```javascript
// Add null checks
if (!slides || slides.length === 0) {
  throw new Error('No slides to export');
}

// Validate slide structure
slides.forEach(slide => {
  if (!slide.title || !slide.content) {
    console.error('Invalid slide structure:', slide);
  }
});
```

### Database Issues

#### **Error: Database connection failed**

```
Error: ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Start if stopped
sudo systemctl start postgresql

# Check connection string
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
```

#### **Error: Redis connection failed**

```
Error: Redis connection to localhost:6379 failed
```

**Solution:**
```bash
# Start Redis
redis-server

# Or with Docker
docker run -d -p 6379:6379 redis:alpine

# Test connection
redis-cli ping
```

### Performance Issues

#### **Slow transcription**

**Optimization:**
```javascript
// Use audio compression
const compressedAudio = await compressAudio(file, {
  bitrate: 64,
  sampleRate: 16000,
  channels: 1
});

// Use streaming
const stream = createReadStream(audioPath);
const transcription = await openai.audio.transcriptions.create({
  file: stream,
  model: 'whisper-1',
  response_format: 'verbose_json'
});
```

#### **High memory usage**

**Solution:**
```javascript
// Implement streaming for large files
const { pipeline } = require('stream');
const { promisify } = require('util');
const pipelineAsync = promisify(pipeline);

// Process in chunks
async function processLargeFile(filePath) {
  const readStream = fs.createReadStream(filePath, {
    highWaterMark: 16 * 1024 // 16KB chunks
  });
  
  await pipelineAsync(
    readStream,
    processStream,
    writeStream
  );
}
```

#### **Slow page load**

**Optimization:**
```javascript
// Implement lazy loading
const SlideViewer = lazy(() => import('./SlideViewer'));

// Use React.memo
const OptimizedComponent = React.memo(Component);

// Implement virtualization for long lists
import { FixedSizeList } from 'react-window';
```

## Debugging Techniques

### Enable Debug Mode

```bash
# Set debug environment
export DEBUG=v2s:*
export LOG_LEVEL=debug
npm run dev
```

### Check Logs

```bash
# View backend logs
tail -f logs/backend.log

# View frontend logs
tail -f .next/trace

# View PM2 logs
pm2 logs
```

### Network Debugging

```bash
# Test API endpoints
curl -X GET http://localhost:3104/api/health

# Test with verbose output
curl -v -X POST http://localhost:3104/api/upload \
  -F "file=@test.mp3"
```

### Browser Debugging

```javascript
// Enable verbose logging
localStorage.setItem('debug', 'v2s:*');

// Check network tab for API calls
// Check console for errors
// Use React Developer Tools
```

## Health Checks

### System Health Check

```bash
#!/bin/bash
# health-check.sh

echo "Checking system health..."

# Check Node version
node -v

# Check npm packages
npm list --depth=0

# Check API endpoints
curl -s http://localhost:3104/api/health

# Check disk space
df -h

# Check memory
free -m

# Check running processes
ps aux | grep node
```

### API Health Check

```javascript
// health-check.js
async function checkHealth() {
  const checks = [
    { name: 'Backend API', url: 'http://localhost:3104/api/health' },
    { name: 'Frontend', url: 'http://localhost:3000' },
    { name: 'OpenAI', check: checkOpenAI },
    { name: 'Claude', check: checkClaude }
  ];
  
  for (const check of checks) {
    try {
      if (check.url) {
        const res = await fetch(check.url);
        console.log(`✅ ${check.name}: ${res.status}`);
      } else {
        await check.check();
        console.log(`✅ ${check.name}: OK`);
      }
    } catch (error) {
      console.error(`❌ ${check.name}: ${error.message}`);
    }
  }
}
```

## Error Recovery

### Automatic Recovery

```javascript
// Implement circuit breaker
class CircuitBreaker {
  constructor(fn, threshold = 5, timeout = 60000) {
    this.fn = fn;
    this.threshold = threshold;
    this.timeout = timeout;
    this.failures = 0;
    this.nextAttempt = Date.now();
  }
  
  async call(...args) {
    if (Date.now() < this.nextAttempt) {
      throw new Error('Circuit breaker is OPEN');
    }
    
    try {
      const result = await this.fn(...args);
      this.failures = 0;
      return result;
    } catch (error) {
      this.failures++;
      if (this.failures >= this.threshold) {
        this.nextAttempt = Date.now() + this.timeout;
      }
      throw error;
    }
  }
}
```

### Manual Recovery Steps

1. **Stop all services**
   ```bash
   pm2 stop all
   ```

2. **Clear temporary files**
   ```bash
   rm -rf temp_uploads/* temp_processed/*
   ```

3. **Reset database**
   ```bash
   npm run db:reset
   ```

4. **Clear caches**
   ```bash
   redis-cli FLUSHALL
   rm -rf .next/cache
   ```

5. **Restart services**
   ```bash
   pm2 restart all
   ```

## Getting Help

### Before Asking for Help

1. Check this troubleshooting guide
2. Search [existing issues](https://github.com/v2s-generator/issues)
3. Try the diagnostic script
4. Collect error logs and system info

### How to Report Issues

Include:
- Error message (full stack trace)
- Steps to reproduce
- System information (OS, Node version)
- Configuration (sanitized .env)
- Relevant logs

### Support Channels

- **GitHub Issues**: Bug reports
- **Discord**: Community support
- **Email**: support@v2s-generator.com
- **Stack Overflow**: Tag with `v2s-generator`

## FAQ

**Q: Why is my audio not being transcribed?**
A: Check audio quality, format support, and API key validity.

**Q: Can I use this offline?**
A: No, the service requires internet for AI APIs.

**Q: How can I increase file size limits?**
A: Modify `MAX_FILE_SIZE` in `.env` and nginx config.

**Q: Why are slides not generating?**
A: Verify Claude API key and check for rate limits.

**Q: How do I reset everything?**
A: Run `npm run reset` to clear all data and caches.

---

## Still Need Help?

If you've tried everything in this guide and still have issues:

1. Create a detailed [GitHub issue](https://github.com/v2s-generator/issues/new)
2. Join our [Discord server](https://discord.gg/v2s-generator)
3. Email support@v2s-generator.com with logs and system info

We're here to help! 🚀