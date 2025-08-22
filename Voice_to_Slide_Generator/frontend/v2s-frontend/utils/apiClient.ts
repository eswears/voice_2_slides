export interface UploadResponse {
  success: boolean;
  fileId: string;
  fileName: string;
  duration: number;
  fileSize: number;
  uploadUrl: string;
}

export interface ProcessingState {
  fileId: string;
  status: 'uploaded' | 'transcribing' | 'generating' | 'completed' | 'error';
  progress: number;
  currentStep: string;
  estimatedTimeRemaining: number;
  error?: ErrorResponse;
}

export interface ErrorResponse {
  success: false;
  error: string;
  message: string;
  retryable?: boolean;
  details?: any;
}

export interface Slide {
  slideNumber: number;
  title: string;
  content: string[];
  speakerNotes: string;
  layout?: 'title' | 'content' | 'conclusion';
}

export interface Presentation {
  title: string;
  slides: Slide[];
  totalSlides: number;
  generatedAt: string;
  metadata?: {
    originalFileName: string;
    transcriptionConfidence: number;
    processingTime: number;
  };
}

export interface ApiClient {
  uploadFile(file: File): Promise<UploadResponse>;
  getStatus(fileId: string): Promise<ProcessingState>;
  getPresentation(fileId: string): Promise<Presentation>;
  exportHtml(fileId: string): Promise<string>;
  exportPdf(fileId: string): Promise<Blob>;
}

class VoiceToSlideApiClient implements ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  async uploadFile(file: File): Promise<UploadResponse> {
    console.log('Uploading file:', { 
      name: file.name, 
      type: file.type, 
      size: file.size 
    });
    
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/api/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Upload failed:', errorData);
      throw new Error(errorData.message || 'Upload failed');
    }

    return response.json();
  }

  async getStatus(fileId: string): Promise<ProcessingState> {
    const response = await fetch(`${this.baseUrl}/api/status/${fileId}`);

    if (!response.ok) {
      throw new Error('Failed to get processing status');
    }

    return response.json();
  }

  async getPresentation(fileId: string): Promise<Presentation> {
    const response = await fetch(`${this.baseUrl}/api/presentation/${fileId}`);

    if (!response.ok) {
      throw new Error('Failed to get presentation');
    }

    const data = await response.json();
    return data.presentation;
  }

  async exportHtml(fileId: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/export/${fileId}/html`);

    if (!response.ok) {
      throw new Error('Failed to export HTML');
    }

    const data = await response.json();
    return data.presentationHtml;
  }

  async exportPdf(fileId: string): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/api/export/${fileId}/pdf`, {
      method: 'POST',
    });

    if (!response.ok) {
      throw new Error('Failed to export PDF');
    }

    return response.blob();
  }

  async processAudioToSlides(fileId: string, filePath: string, onProgress?: (state: ProcessingState) => void, preferences?: any): Promise<Presentation> {
    try {
      // Step 1: Transcribe audio
      if (onProgress) {
        onProgress({
          fileId,
          status: 'transcribing',
          progress: 25,
          currentStep: 'Transcribing audio...',
          estimatedTimeRemaining: 90
        });
      }

      const transcribeResponse = await fetch(`${this.baseUrl}/api/transcribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fileId, audioPath: filePath, preferences }),
      });

      if (!transcribeResponse.ok) {
        const errorData = await transcribeResponse.json();
        throw new Error(errorData.message || 'Transcription failed');
      }

      const transcriptionResult = await transcribeResponse.json();

      // Step 2: Generate slides
      if (onProgress) {
        onProgress({
          fileId,
          status: 'generating',
          progress: 75,
          currentStep: 'Generating slides...',
          estimatedTimeRemaining: 60
        });
      }

      const generateResponse = await fetch(`${this.baseUrl}/api/generate-slides`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          fileId, 
          transcription: transcriptionResult.transcription,
          preferences: preferences || {}
          // slideCount will be calculated automatically based on content length and complexity
        }),
      });

      if (!generateResponse.ok) {
        const errorData = await generateResponse.json();
        throw new Error(errorData.message || 'Slide generation failed');
      }

      const slideResult = await generateResponse.json();

      // Step 3: Complete
      if (onProgress) {
        onProgress({
          fileId,
          status: 'completed',
          progress: 100,
          currentStep: 'Presentation ready!',
          estimatedTimeRemaining: 0
        });
      }

      return slideResult.presentation;

    } catch (error) {
      if (onProgress) {
        onProgress({
          fileId,
          status: 'error',
          progress: 0,
          currentStep: 'Processing failed',
          estimatedTimeRemaining: 0,
          error: {
            success: false,
            error: 'PROCESSING_FAILED',
            message: error instanceof Error ? error.message : 'Unknown error',
            retryable: true
          }
        });
      }
      throw error;
    }
  }
}

export const apiClient = new VoiceToSlideApiClient('http://localhost:3103');

export { VoiceToSlideApiClient };