# Frontend State Management - Voice-to-Slide Generator

## Overview
This document defines the frontend state management architecture aligned with API contracts from Phase 2A.

## Application State Structure

### Core State Interface
```typescript
interface AppState {
  // Processing flow state
  currentStage: ProcessingStage;
  progress: number;           // 0-100 from backend polling
  fileId: string;            // UUID from upload response
  error: string;             // Error message for display

  // Data state
  slides: FrontendSlide[];   // Converted from API Slide format
  
  // UI state (local component state)
  // - audio recording state (AudioRecorder)
  // - slide navigation state (SlideViewer)
}

type ProcessingStage = 'idle' | 'uploading' | 'transcribing' | 'generating' | 'exporting' | 'completed' | 'error';
```

### Data Flow Architecture
```
[AudioRecorder] → [API Client] → [Backend] → [Polling] → [State Updates] → [Components]
     ↓              ↓              ↓           ↓             ↓              ↓
   Audio File → Upload → Process → Status → Progress → UI Updates
```

## API Client Integration

### Client Interface Implementation
```typescript
// Location: /utils/apiClient.ts
class VoiceToSlideApiClient implements ApiClient {
  uploadFile(file: File): Promise<UploadResponse>
  getStatus(fileId: string): Promise<ProcessingState>
  getPresentation(fileId: string): Promise<Presentation>
  exportHtml(fileId: string): Promise<string>
  exportPdf(fileId: string): Promise<Blob>
  pollForCompletion(fileId: string, onProgress): Promise<Presentation>
}
```

### Status Polling Strategy
- **Interval**: 2 seconds
- **Timeout**: 5 minutes (150 polls)
- **Progress Callback**: Real-time UI updates
- **Error Handling**: Automatic retry with user notification

## State Management Pattern

### React State Hooks
```typescript
// Main application state
const [currentStage, setCurrentStage] = useState<ProcessingStage>('idle');
const [slides, setSlides] = useState<FrontendSlide[]>([]);
const [error, setError] = useState<string>('');
const [fileId, setFileId] = useState<string>('');
const [progress, setProgress] = useState<number>(0);
```

### State Transitions
```
idle → uploading → transcribing → generating → exporting → completed
  ↓       ↓           ↓            ↓           ↓           ↓
Reset  Upload     Whisper      Claude     Backend    Display
       File       Process      Generate   Export     Results
```

## Component Responsibilities

### AudioRecorder Component
- **State**: Local recording state (time, audio level, media stream)
- **Output**: `onAudioReady(audioBlob: Blob, fileName: string)`
- **Error Handling**: Microphone access, file validation

### ProgressIndicator Component
- **Props**: `currentStage`, `progress`, `error`
- **Display**: Visual progress, stage descriptions, error messages
- **Updates**: Real-time progress from polling

### SlideViewer Component
- **Props**: `slides`, `onExportHTML`, `onExportPDF`
- **State**: Local navigation state (current slide, notes toggle)
- **Features**: Keyboard navigation, speaker notes, export actions

## Error Handling Strategy

### Error Types and Responses
```typescript
interface ErrorResponse {
  success: false;
  error: string;              // 'FILE_TOO_LONG', 'TRANSCRIPTION_FAILED', etc.
  message: string;            // User-friendly message
  retryable?: boolean;        // Can user retry operation
}
```

### Error Display Pattern
- **Location**: Top of main container
- **Style**: Red banner with retry button
- **Actions**: Clear error and reset to idle state
- **Logging**: Console error for debugging

## Export Functionality

### Dual Export Strategy
1. **Backend Export (Primary)**: Uses `/api/export/{fileId}/{format}`
2. **Frontend Export (Fallback)**: Local jsPDF/HTML generation

### Export Flow
```typescript
handleExportPDF = async () => {
  try {
    const pdfBlob = await apiClient.exportPdf(fileId);
    downloadBlob(pdfBlob, 'presentation.pdf');
  } catch (backendError) {
    // Fallback to frontend export
    exportToPDF(slides, 'presentation');
  }
}
```

## Data Transformation

### API to Frontend Slide Conversion
```typescript
// API Contract Slide → Frontend Slide
const frontendSlides: FrontendSlide[] = presentation.slides.map(slide => ({
  id: `slide-${slide.slideNumber}`,      // slideNumber → id
  title: slide.title,                    // Direct mapping
  content: slide.content,                // Direct mapping (string[])
  speakerNotes: slide.speakerNotes       // Direct mapping
}));
```

## Performance Considerations

### State Updates
- **Debounced Progress**: 2-second polling interval prevents excessive re-renders
- **Memoization**: SlideViewer uses React.memo for slide navigation
- **Lazy Loading**: Export functions only execute on user action

### Memory Management
- **File Cleanup**: Audio blobs released after upload
- **URL Revocation**: Download URLs cleaned up after use
- **Component Cleanup**: Media streams stopped on unmount

## Integration Points

### Backend Dependencies
- **Upload Endpoint**: `/api/upload` - File upload with validation
- **Status Endpoint**: `/api/status/{fileId}` - Progress polling
- **Presentation Endpoint**: `/api/presentation/{fileId}` - Final data
- **Export Endpoints**: `/api/export/{fileId}/{format}` - File generation

### Frontend Components
- **Main App**: `app/page.tsx` - Central state management
- **API Client**: `utils/apiClient.ts` - Backend communication
- **Components**: Isolated state for UI concerns only

## Testing Strategy

### State Management Testing
- **Unit Tests**: State transitions and error handling
- **Integration Tests**: API client with mock responses
- **E2E Tests**: Complete flow from upload to export

### Error Scenario Testing
- **Network Failures**: Timeout and retry behavior
- **Invalid Files**: File validation and error display
- **Backend Errors**: Error parsing and user feedback

---
**Phase**: 2A API Contract Synchronization  
**Status**: ✅ COMPLETED  
**Integration**: Ready for Phase 2C Frontend Integration