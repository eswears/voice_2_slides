# 🔍 Debugging Guide - Voice-to-Slide Generator

## Quick Start Debugging

### Step 1: Check Your Environment

```bash
node debug_test.js
```

This will check:
- ✅ Environment variables (OPENAI_API_KEY)
- ✅ OpenAI API connection
- ✅ FFmpeg installation
- ✅ Server health
- ✅ File system permissions
- ✅ All services

### Step 2: Interactive Launch

```bash
node debug_launch.js
```

Choose from:
1. Normal mode - Regular server start
2. Debug mode - With Chrome DevTools debugging
3. Development mode - With auto-reload (nodemon)
4. Test mode - Run all tests

## Common Issues & Solutions

### 🔴 Issue: "OPENAI_API_KEY is missing"

**Solution:**
1. Create a `.env` file in the backend directory
2. Add your OpenAI API key:
```
OPENAI_API_KEY=sk-your-api-key-here
```

### 🔴 Issue: "FFmpeg not found"

**Solution:**
1. Download FFmpeg from https://ffmpeg.org/download.html
2. Add FFmpeg to your system PATH
3. Verify with: `ffmpeg -version`

### 🔴 Issue: "Port 3103 already in use"

**Solution:**
```bash
# Windows
netstat -ano | findstr :3103
# Kill the process using the PID

# Or change the port in .env:
PORT=3104
```

### 🔴 Issue: "Transcription timeout for large files"

**Solution:**
The parallel processing feature is implemented for large files:
- Files > 25MB are automatically split into chunks
- Chunks are transcribed in parallel
- Use `useParallel: true` in the API call

### 🔴 Issue: "Export routes not working"

**Current Status:** The export routes are defined but may need server restart:
```javascript
// These routes are available:
GET /api/export/:fileId/html
POST /api/export/:fileId/pdf
```

## Testing Individual Components

### Test OpenAI Connection Only
```bash
node test_quick_api.js
```

### Test Small Audio File
```bash
node test_small_audio.js
```

### Test Parallel Processing
```bash
node test_parallel_direct.js
```

### Full E2E Test (Small File)
```bash
node test_e2e_with_small_file.js
```

## Debug Mode with Chrome DevTools

1. Start server in debug mode:
```bash
node --inspect server.js
```

2. Open Chrome and go to: `chrome://inspect`

3. Click "inspect" under Remote Target

4. Set breakpoints in the Sources tab

## Monitoring Logs

### Enable Detailed Logging
Add to your `.env`:
```
LOG_LEVEL=debug
```

### View Real-time Logs
```bash
# Windows PowerShell
Get-Content server.log -Wait

# Or use npm script
npm run dev
```

## Performance Debugging

### Check Memory Usage
```javascript
// Add to server.js
setInterval(() => {
    const used = process.memoryUsage();
    console.log('Memory:', {
        rss: `${Math.round(used.rss / 1024 / 1024)} MB`,
        heap: `${Math.round(used.heapUsed / 1024 / 1024)} MB`
    });
}, 30000);
```

### Profile CPU Usage
```bash
node --prof server.js
# Process the log file
node --prof-process isolate-*.log > profile.txt
```

## API Testing with cURL

### Health Check
```bash
curl http://localhost:3103/api/health
```

### Upload Audio
```bash
curl -X POST -F "file=@test.mp3" http://localhost:3103/api/upload
```

### Check Status
```bash
curl http://localhost:3103/api/status/{fileId}
```

### Transcribe
```bash
curl -X POST http://localhost:3103/api/transcribe \
  -H "Content-Type: application/json" \
  -d '{"fileId":"test","audioPath":"./test.mp3","useParallel":true}'
```

## Development Tips

### Auto-reload During Development
```bash
npm install -D nodemon
npx nodemon server.js
```

### Environment-specific Configs
```javascript
// .env.development
PORT=3103
LOG_LEVEL=debug

// .env.production  
PORT=80
LOG_LEVEL=error
```

### VS Code Debug Configuration
Add to `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Server",
      "program": "${workspaceFolder}/backend/server.js",
      "envFile": "${workspaceFolder}/backend/.env",
      "console": "integratedTerminal"
    }
  ]
}
```

## Troubleshooting Checklist

Before reporting issues, check:

- [ ] Node.js version >= 18.0.0
- [ ] npm packages installed (`npm install`)
- [ ] .env file exists with OPENAI_API_KEY
- [ ] FFmpeg is installed and in PATH
- [ ] Port 3103 is not in use
- [ ] Test directories are created
- [ ] Server is running (`npm start`)
- [ ] No firewall blocking port 3103

## Getting Help

1. Run `node debug_test.js` first
2. Check the error messages carefully
3. Look at server logs
4. Test with small files first
5. Use debug mode for detailed inspection

## Current Known Issues

1. **Large File Timeouts**: Files >80MB may timeout
   - Workaround: Use parallel processing
   - Set `useParallel: true` in API calls

2. **Export Routes**: May return 404
   - Workaround: Restart server
   - Check route registration in server.js

3. **Memory Usage**: Large files may cause high memory
   - Monitor with process.memoryUsage()
   - Implement streaming for very large files

---

**Last Updated**: August 2025
**Version**: 1.0.0