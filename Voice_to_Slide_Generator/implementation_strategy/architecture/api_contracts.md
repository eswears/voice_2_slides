# Voice-to-Slide Generator - API Contracts

## Overview
This document defines the API contracts that all agents must implement and follow during Phase 2A synchronization.

## Backend API Endpoints (Agent-1 Responsibility)

### 1. File Upload Endpoint
```http
POST /api/upload
Content-Type: multipart/form-data

Request:
- file: audio file (MP3/WAV/M4A, max 3 minutes)

Response (200):
{
  "success": true,
  "fileId": "uuid-string",
  "fileName": "original-name.m4a",
  "duration": 180.5,
  "fileSize": 2048576,
  "uploadUrl": "/temp/uuid-string.m4a"
}

Response (400):
{
  "success": false,
  "error": "FILE_TOO_LONG" | "INVALID_FORMAT" | "FILE_TOO_LARGE",
  "message": "File duration exceeds 3 minutes"
}
```

### 2. Processing Status Endpoint
```http
GET /api/status/{fileId}

Response (200):
{
  "fileId": "uuid-string",
  "status": "uploaded" | "transcribing" | "generating" | "completed" | "error",
  "progress": 0-100,
  "currentStep": "Transcribing audio..." | "Generating slides...",
  "estimatedTimeRemaining": 120
}
```

## Speech Processing Interface (Agent-2 Responsibility)

### 3. Transcription Endpoint
```http
POST /api/transcribe
Content-Type: application/json

Request:
{
  "fileId": "uuid-string",
  "audioPath": "/temp/uuid-string.m4a"
}

Response (200):
{
  "success": true,
  "fileId": "uuid-string",
  "transcription": "Full transcribed text here...",
  "confidence": 0.97,
  "duration": 180.5,
  "wordCount": 250
}

Response (500):
{
  "success": false,
  "error": "TRANSCRIPTION_FAILED",
  "message": "OpenAI Whisper API error",
  "retryable": true
}
```

## Content Generation Interface (Agent-3 Responsibility)

### 4. Slide Generation Endpoint
```http
POST /api/generate-slides
Content-Type: application/json

Request:
{
  "fileId": "uuid-string",
  "transcription": "Full transcribed text...",
  "slideCount": 5
}

Response (200):
{
  "success": true,
  "fileId": "uuid-string",
  "presentation": {
    "title": "Generated Presentation Title",
    "slides": [
      {
        "slideNumber": 1,
        "title": "Introduction",
        "content": ["Bullet point 1", "Bullet point 2"],
        "speakerNotes": "Detailed speaking notes for this slide..."
      },
      // ... minimum 4 more slides
    ],
    "totalSlides": 5,
    "generatedAt": "2024-01-01T12:00:00Z"
  }
}

Response (500):
{
  "success": false,
  "error": "GENERATION_FAILED",
  "message": "Claude API error",
  "retryable": true
}
```

## Export Interface (Shared Agent-3/Agent-4)

### 5. Export Endpoints
```http
GET /api/export/{fileId}/html

Response (200):
{
  "success": true,
  "exportUrl": "/exports/uuid-string.html",
  "presentationHtml": "<html>...</html>"
}

POST /api/export/{fileId}/pdf

Response (200):
{
  "success": true,
  "downloadUrl": "/downloads/uuid-string.pdf",
  "fileName": "presentation.pdf"
}
```

## Data Structures

### Slide Data Structure
```typescript
interface Slide {
  slideNumber: number;
  title: string;
  content: string[];           // Array of bullet points or content blocks
  speakerNotes: string;       // Speaking notes for presenter
  layout?: "title" | "content" | "conclusion";
}

interface Presentation {
  title: string;
  slides: Slide[];
  totalSlides: number;
  generatedAt: string;        // ISO timestamp
  metadata?: {
    originalFileName: string;
    transcriptionConfidence: number;
    processingTime: number;
  };
}
```

### Error Response Structure
```typescript
interface ErrorResponse {
  success: false;
  error: string;              // Error code
  message: string;            // Human-readable message
  retryable?: boolean;        // Whether operation can be retried
  details?: any;              // Additional error context
}
```

### File Processing State
```typescript
type ProcessingStatus = 
  | "uploaded"      // File uploaded, waiting for processing
  | "transcribing"  // OpenAI Whisper processing
  | "generating"    // Claude generating slides
  | "completed"     // Ready for export
  | "error";        // Processing failed

interface ProcessingState {
  fileId: string;
  status: ProcessingStatus;
  progress: number;           // 0-100
  currentStep: string;
  estimatedTimeRemaining: number; // seconds
  error?: ErrorResponse;
}
```

## Frontend State Management (Agent-4 Responsibility)

### React State Structure
```typescript
interface AppState {
  currentStep: "upload" | "processing" | "preview" | "export";
  fileInfo: {
    fileId?: string;
    fileName?: string;
    duration?: number;
  };
  processing: ProcessingState;
  presentation?: Presentation;
  error?: ErrorResponse;
}
```

### Frontend API Client Interface
```typescript
interface ApiClient {
  uploadFile(file: File): Promise<UploadResponse>;
  getStatus(fileId: string): Promise<ProcessingState>;
  getPresentation(fileId: string): Promise<Presentation>;
  exportHtml(fileId: string): Promise<string>;
  exportPdf(fileId: string): Promise<Blob>;
}
```

## Phase 2A Synchronization Checklist

### All Agents Must Agree On:
- [ ] API endpoint URLs and HTTP methods
- [ ] Request/response JSON schemas
- [ ] Error code constants and meanings
- [ ] File upload size and duration limits
- [ ] Progress reporting format
- [ ] Data structure field names and types
- [ ] Export file naming conventions

### Agent-1 Must Provide:
- [ ] Backend server port and CORS configuration
- [ ] File upload endpoint implementation
- [ ] Status polling endpoint implementation
- [ ] Temporary file storage strategy

### Agent-2 Must Provide:
- [ ] Transcription service interface
- [ ] Expected audio format handling
- [ ] Error response format for failed transcriptions
- [ ] Processing time estimates

### Agent-3 Must Provide:
- [ ] Slide generation service interface
- [ ] Slide data structure specification
- [ ] Minimum slide count guarantee (5+)
- [ ] Speaker notes format

### Agent-4 Must Provide:
- [ ] Frontend API client implementation
- [ ] State management structure
- [ ] UI component prop interfaces
- [ ] Export functionality requirements

## Integration Testing Contract

### End-to-End Test Scenario
1. Upload test audio file via frontend
2. Monitor status updates through polling
3. Receive completed presentation data
4. Display slides in frontend
5. Export to both HTML and PDF
6. Validate all data flows correctly

### Performance Contracts
- File upload: < 30 seconds
- Transcription: < 90 seconds  
- Slide generation: < 120 seconds
- Export generation: < 15 seconds
- Total end-to-end: < 5 minutes

---
**Parent Documents:** [../status_master.md](../status_master.md) | [README.md](README.md)