# 🔌 API Reference

## Overview

The Voice-to-Slide Generator API provides RESTful endpoints for audio processing, transcription, and slide generation. All API endpoints are prefixed with `/api` and return JSON responses.

## Base URL

```
Development: http://localhost:3104/api
Production: https://api.v2s-generator.com/api
```

## Authentication

Currently, the API operates without authentication for development. Production deployment should implement API key authentication.

```http
Authorization: Bearer YOUR_API_KEY
```

## Rate Limiting

| Tier | Requests/Min | Requests/Hour | Max File Size |
|------|--------------|---------------|---------------|
| Free | 10 | 100 | 10MB |
| Pro | 60 | 1000 | 50MB |
| Enterprise | Unlimited | Unlimited | 500MB |

## API Endpoints

### Health Check

#### `GET /api/health`

Check if the API service is running and healthy.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-20T10:30:00Z",
  "version": "1.0.0",
  "uptime": 3600,
  "services": {
    "database": "connected",
    "redis": "connected",
    "storage": "available"
  }
}
```

**Status Codes:**
- `200 OK` - Service is healthy
- `503 Service Unavailable` - Service is unhealthy

---

### File Upload

#### `POST /api/upload`

Upload an audio file for processing.

**Request:**
```http
POST /api/upload
Content-Type: multipart/form-data

file: [binary data]
```

**Supported Formats:**
- MP3 (`.mp3`)
- M4A (`.m4a`)
- WebM (`.webm`)
- WAV (`.wav`)
- OGG (`.ogg`)

**Response:**
```json
{
  "success": true,
  "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "fileName": "presentation.mp3",
  "uploadUrl": "/temp/f47ac10b-58cc-4372-a567-0e02b2c3d479.mp3",
  "fileSize": 4567890,
  "duration": 180,
  "message": "File uploaded successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "INVALID_FILE_TYPE",
  "message": "File type not supported. Supported types: mp3, m4a, webm, wav, ogg"
}
```

**Status Codes:**
- `200 OK` - File uploaded successfully
- `400 Bad Request` - Invalid file or request
- `413 Payload Too Large` - File exceeds size limit
- `415 Unsupported Media Type` - Invalid file format
- `500 Internal Server Error` - Server error

---

### Transcribe Audio

#### `POST /api/transcribe`

Transcribe audio file to text using OpenAI Whisper.

**Request:**
```json
{
  "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "audioPath": "/temp/f47ac10b-58cc-4372-a567-0e02b2c3d479.mp3",
  "preferences": {
    "language": "en",
    "model": "whisper-1"
  }
}
```

**Response:**
```json
{
  "success": true,
  "transcription": "Hello everyone, today I want to talk about artificial intelligence...",
  "duration": 180,
  "wordCount": 450,
  "language": "en",
  "confidence": 0.95,
  "segments": [
    {
      "start": 0,
      "end": 10.5,
      "text": "Hello everyone, today I want to talk about artificial intelligence"
    }
  ]
}
```

**Status Codes:**
- `200 OK` - Transcription successful
- `400 Bad Request` - Invalid request parameters
- `404 Not Found` - File not found
- `500 Internal Server Error` - Transcription failed

---

### Generate Slides

#### `POST /api/generate-slides`

Generate presentation slides from transcribed text.

**Request:**
```json
{
  "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "transcription": "Hello everyone, today I want to talk about...",
  "preferences": {
    "slideCount": "auto",
    "theme": "professional",
    "includeNotes": true,
    "language": "en"
  }
}
```

**Response:**
```json
{
  "success": true,
  "presentation": {
    "id": "pres_123456",
    "title": "Introduction to Artificial Intelligence",
    "slides": [
      {
        "slideNumber": 1,
        "title": "Welcome & Introduction",
        "content": [
          "Overview of AI fundamentals",
          "Historical context and evolution",
          "Current applications"
        ],
        "speakerNotes": "Start with a warm greeting. Emphasize the transformative nature of AI.",
        "theme": "ocean",
        "duration": 30
      }
    ],
    "totalSlides": 8,
    "estimatedDuration": 180,
    "generatedAt": "2024-01-20T10:30:00Z"
  }
}
```

**Status Codes:**
- `200 OK` - Slides generated successfully
- `400 Bad Request` - Invalid request
- `404 Not Found` - File not found
- `500 Internal Server Error` - Generation failed

---

### Get Presentation

#### `GET /api/presentation/:fileId`

Retrieve a generated presentation.

**Response:**
```json
{
  "success": true,
  "presentation": {
    "id": "pres_123456",
    "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "title": "Introduction to Artificial Intelligence",
    "slides": [...],
    "metadata": {
      "createdAt": "2024-01-20T10:30:00Z",
      "updatedAt": "2024-01-20T10:35:00Z",
      "version": 1,
      "exports": ["html", "pdf"]
    }
  }
}
```

**Status Codes:**
- `200 OK` - Presentation found
- `404 Not Found` - Presentation not found
- `500 Internal Server Error` - Server error

---

### Export Presentation

#### `POST /api/export/:fileId/html`

Export presentation as HTML.

**Response:**
```json
{
  "success": true,
  "downloadUrl": "/downloads/f47ac10b-58cc-4372-a567-0e02b2c3d479.html",
  "fileName": "presentation.html",
  "fileSize": 45678,
  "expiresAt": "2024-01-20T11:30:00Z"
}
```

#### `POST /api/export/:fileId/pdf`

Export presentation as PDF.

**Response:**
```json
{
  "success": true,
  "downloadUrl": "/downloads/f47ac10b-58cc-4372-a567-0e02b2c3d479.pdf",
  "fileName": "presentation.pdf",
  "fileSize": 234567,
  "expiresAt": "2024-01-20T11:30:00Z"
}
```

**Status Codes:**
- `200 OK` - Export successful
- `404 Not Found` - Presentation not found
- `500 Internal Server Error` - Export failed

---

### Job Status

#### `GET /api/status/:fileId`

Get the processing status of a job.

**Response:**
```json
{
  "success": true,
  "status": "processing",
  "progress": 65,
  "currentStep": "Generating slides",
  "steps": [
    {
      "name": "Upload",
      "status": "completed",
      "duration": 2.3
    },
    {
      "name": "Transcription",
      "status": "completed",
      "duration": 18.5
    },
    {
      "name": "Slide Generation",
      "status": "processing",
      "progress": 45
    }
  ],
  "estimatedTimeRemaining": 15,
  "startedAt": "2024-01-20T10:30:00Z"
}
```

**Status Values:**
- `pending` - Job queued
- `processing` - Job in progress
- `completed` - Job finished successfully
- `failed` - Job failed
- `cancelled` - Job cancelled

---

## WebSocket Events

Connect to WebSocket for real-time updates:

```javascript
const ws = new WebSocket('ws://localhost:3104/ws');

ws.on('connect', () => {
  ws.send(JSON.stringify({
    type: 'subscribe',
    fileId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479'
  }));
});

ws.on('message', (data) => {
  const event = JSON.parse(data);
  console.log(event);
});
```

### Event Types

#### `progress`
```json
{
  "type": "progress",
  "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "progress": 75,
  "currentStep": "Generating slides",
  "message": "Processing slide 5 of 8"
}
```

#### `completed`
```json
{
  "type": "completed",
  "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "presentation": {...}
}
```

#### `error`
```json
{
  "type": "error",
  "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "error": "TRANSCRIPTION_FAILED",
  "message": "Failed to transcribe audio"
}
```

---

## Error Codes

| Code | Description | Resolution |
|------|-------------|------------|
| `INVALID_FILE_TYPE` | Unsupported file format | Use supported audio formats |
| `FILE_TOO_LARGE` | File exceeds size limit | Compress or trim audio |
| `TRANSCRIPTION_FAILED` | Whisper API error | Retry or check audio quality |
| `GENERATION_FAILED` | Claude API error | Retry request |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Wait and retry |
| `INVALID_API_KEY` | Authentication failed | Check API key |
| `INSUFFICIENT_CREDITS` | Out of credits | Upgrade plan |
| `JOB_NOT_FOUND` | Job ID not found | Check file ID |
| `EXPORT_FAILED` | Export generation failed | Retry export |

---

## Request Examples

### cURL

```bash
# Upload file
curl -X POST http://localhost:3104/api/upload \
  -F "file=@presentation.mp3"

# Transcribe
curl -X POST http://localhost:3104/api/transcribe \
  -H "Content-Type: application/json" \
  -d '{
    "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "audioPath": "/temp/f47ac10b-58cc-4372-a567-0e02b2c3d479.mp3"
  }'

# Generate slides
curl -X POST http://localhost:3104/api/generate-slides \
  -H "Content-Type: application/json" \
  -d '{
    "fileId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "transcription": "..."
  }'
```

### JavaScript/Fetch

```javascript
// Upload file
const formData = new FormData();
formData.append('file', audioFile);

const uploadResponse = await fetch('/api/upload', {
  method: 'POST',
  body: formData
});

const { fileId } = await uploadResponse.json();

// Transcribe
const transcribeResponse = await fetch('/api/transcribe', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    fileId,
    audioPath: `/temp/${fileId}.mp3`
  })
});

const { transcription } = await transcribeResponse.json();

// Generate slides
const slidesResponse = await fetch('/api/generate-slides', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    fileId,
    transcription
  })
});

const { presentation } = await slidesResponse.json();
```

### Python

```python
import requests

# Upload file
with open('presentation.mp3', 'rb') as f:
    files = {'file': f}
    response = requests.post('http://localhost:3104/api/upload', files=files)
    data = response.json()
    file_id = data['fileId']

# Transcribe
transcribe_data = {
    'fileId': file_id,
    'audioPath': f'/temp/{file_id}.mp3'
}
response = requests.post('http://localhost:3104/api/transcribe', json=transcribe_data)
transcription = response.json()['transcription']

# Generate slides
slides_data = {
    'fileId': file_id,
    'transcription': transcription
}
response = requests.post('http://localhost:3104/api/generate-slides', json=slides_data)
presentation = response.json()['presentation']
```

---

## Response Headers

All API responses include the following headers:

```http
X-Request-ID: f47ac10b-58cc-4372-a567-0e02b2c3d479
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1705747800
Content-Type: application/json
Cache-Control: no-cache
```

---

## Pagination

For endpoints that return lists (future implementation):

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "perPage": 20,
    "total": 145,
    "totalPages": 8,
    "hasNext": true,
    "hasPrevious": false
  }
}
```

---

## Versioning

The API uses URL versioning. Current version is v1 (implicit).

Future versions will be accessed via:
```
/api/v2/endpoint
```

---

## SDKs

Official SDKs are planned for:
- JavaScript/TypeScript
- Python
- Go
- Java
- PHP

---

## Webhooks (Future)

Configure webhooks to receive notifications:

```json
{
  "url": "https://your-app.com/webhook",
  "events": ["transcription.completed", "slides.generated"],
  "secret": "webhook_secret_key"
}
```

---

## Testing

Use the sandbox environment for testing:
```
https://sandbox.api.v2s-generator.com/api
```

Test API keys:
- `test_pk_1234567890` - Test public key
- `test_sk_0987654321` - Test secret key

---

## Support

For API support:
- Email: api-support@v2s-generator.com
- Documentation: https://docs.v2s-generator.com/api
- Status Page: https://status.v2s-generator.com