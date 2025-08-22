'use client';

import { CheckCircle, Clock, AlertCircle } from 'lucide-react';

export type ProcessingStage = 
  | 'idle'
  | 'uploading'
  | 'transcribing'
  | 'generating'
  | 'exporting'
  | 'completed'
  | 'error';

interface ProgressIndicatorProps {
  currentStage: ProcessingStage;
  progress?: number;
  error?: string;
}

const stages = [
  { key: 'uploading', label: 'Uploading Audio', description: 'Processing your audio file...' },
  { key: 'transcribing', label: 'Voice to Text', description: 'Converting speech to text...' },
  { key: 'generating', label: 'Creating Slides', description: 'Generating presentation content...' },
  { key: 'exporting', label: 'Finalizing', description: 'Preparing your presentation...' }
] as const;

export default function ProgressIndicator({ currentStage, progress = 0, error }: ProgressIndicatorProps) {
  if (currentStage === 'idle') return null;

  const getStageStatus = (stageKey: string): 'completed' | 'active' | 'pending' | 'error' => {
    if (currentStage === 'error') return 'error';
    
    const currentIndex = stages.findIndex(s => s.key === currentStage);
    const stageIndex = stages.findIndex(s => s.key === stageKey);
    
    if (currentStage === 'completed') return 'completed';
    if (stageIndex < currentIndex) return 'completed';
    if (stageIndex === currentIndex) return 'active';
    return 'pending';
  };

  const getStageIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'active':
        return <Clock className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-gray-300" />;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          {currentStage === 'completed' ? 'Processing Complete!' : 'Processing Your Audio'}
        </h2>
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
      </div>

      {/* Progress Steps */}
      <div className="space-y-4">
        {stages.map((stage, index) => {
          const status = getStageStatus(stage.key);
          const isLast = index === stages.length - 1;

          return (
            <div key={stage.key} className="relative">
              {/* Connection line */}
              {!isLast && (
                <div className="absolute left-2.5 top-8 w-0.5 h-8 bg-gray-200">
                  <div 
                    className={`w-full transition-all duration-500 ${
                      status === 'completed' ? 'bg-green-500 h-full' : 
                      status === 'active' ? 'bg-blue-500 h-1/2' : 'h-0'
                    }`}
                  />
                </div>
              )}

              {/* Step content */}
              <div className="flex items-start space-x-3">
                {/* Icon */}
                <div className="flex-shrink-0 mt-0.5">
                  {getStageIcon(status)}
                </div>

                {/* Content */}
                <div className="flex-grow">
                  <h3 className={`font-semibold ${
                    status === 'completed' ? 'text-green-700' :
                    status === 'active' ? 'text-blue-700' :
                    status === 'error' ? 'text-red-700' :
                    'text-gray-500'
                  }`}>
                    {stage.label}
                  </h3>
                  <p className={`text-sm ${
                    status === 'active' ? 'text-gray-700' : 'text-gray-500'
                  }`}>
                    {stage.description}
                  </p>
                </div>

                {/* Active indicator */}
                {status === 'active' && (
                  <div className="flex-shrink-0">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion message */}
      {currentStage === 'completed' && (
        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="font-medium text-green-700">
              Your presentation is ready!
            </span>
          </div>
        </div>
      )}

      {/* Progress bar */}
      {currentStage !== 'completed' && currentStage !== 'error' && (
        <div className="mt-6">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-500"
              style={{ 
                width: `${progress > 0 ? progress : ((stages.findIndex(s => s.key === currentStage) + 1) / stages.length) * 100}%` 
              }}
            />
          </div>
          <p className="text-sm text-gray-500 mt-2 text-center">
            {progress > 0 ? `${Math.round(progress)}% complete` : `Step ${stages.findIndex(s => s.key === currentStage) + 1} of ${stages.length}`}
          </p>
        </div>
      )}
    </div>
  );
}