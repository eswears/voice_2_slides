'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, Upload, Sparkles, Zap, FileAudio, 
  ChevronRight, Loader2, Check, X,
  Presentation, Download, Eye
} from 'lucide-react';
import AudioRecorder from '@/components/AudioRecorder';
import ProgressIndicator from '@/components/ProgressIndicator';
import SlideViewer from '@/components/SlideViewer';
import { apiClient, ProcessingState } from '@/utils/apiClient';
import { exportToPDF, exportToHTML } from '@/utils/exportUtils';

interface FrontendSlide {
  id: string;
  title: string;
  content: string[];
  speakerNotes: string;
}

export default function HomePage() {
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [slides, setSlides] = useState<FrontendSlide[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);

  const handleAudioReady = useCallback(async (audioBlob: Blob, fileName: string, preferences?: any) => {
    setStatus('processing');
    setError(null);
    setProgress(0);
    
    // Store preferences for later use in slide generation
    if (preferences) {
      console.log('Slide preferences received:', preferences);
    }
    
    try {
      await processAudio(audioBlob, fileName, preferences);
    } catch (err: any) {
      setStatus('error');
      setError(err.message || 'Failed to process audio');
      console.error('Processing error:', err);
    }
  }, []);

  const processAudio = async (audioBlob: Blob, fileName: string, preferences?: any) => {
    try {
      // Step 1: Upload
      setCurrentStep('Uploading audio file...');
      setProgress(10);
      const file = new File([audioBlob], fileName, { type: audioBlob.type });
      const uploadResult = await apiClient.uploadFile(file);
      setFileId(uploadResult.fileId);
      
      // Step 2: Process audio through transcription and slide generation
      const presentation = await apiClient.processAudioToSlides(
        uploadResult.fileId,
        uploadResult.uploadUrl,
        (state: ProcessingState) => {
          switch (state.status) {
            case 'transcribing':
              setCurrentStep('Transcribing audio with AI...');
              setProgress(30);
              break;
            case 'generating':
              setCurrentStep('Generating presentation slides...');
              setProgress(60);
              break;
            case 'completed':
              setCurrentStep('Finalizing your presentation...');
              setProgress(90);
              break;
          }
        },
        preferences
      );
      
      // Step 3: Convert API slides to frontend format
      const frontendSlides: FrontendSlide[] = presentation.slides.map(slide => ({
        id: `slide-${slide.slideNumber}`,
        title: slide.title,
        content: slide.content,
        speakerNotes: slide.speakerNotes
      }));
      
      setSlides(frontendSlides);
      setStatus('completed');
      setProgress(100);
      setCurrentStep('Your presentation is ready!');
      
    } catch (error: any) {
      console.error('Processing error:', error);
      setStatus('error');
      setError(error.message || 'An error occurred during processing');
    }
  };

  const handleExportPDF = () => {
    if (slides.length === 0) return;
    exportToPDF(slides, 'Presentation');
  };

  const handleExportHTML = () => {
    if (slides.length === 0) return;
    exportToHTML(slides, 'Presentation');
  };

  const resetApp = () => {
    setStatus('idle');
    setProgress(0);
    setCurrentStep('');
    setSlides([]);
    setError(null);
    setFileId(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {status === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto"
            >
              {/* Hero Section */}
              <div className="text-center mb-16">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", duration: 0.8 }}
                  className="inline-flex items-center justify-center w-20 h-20 mb-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full shadow-glow-lg"
                >
                  <Sparkles className="w-10 h-10 text-white" />
                </motion.div>
                
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-7xl font-bold mb-6 text-gradient"
                >
                  Voice to Slides
                </motion.h1>
                
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl text-gray-300 mb-8 max-w-3xl mx-auto"
                >
                  Transform your voice into stunning presentations with the power of AI
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="flex items-center justify-center gap-8 mb-12"
                >
                  <div className="flex items-center gap-2 text-gray-400">
                    <Zap className="w-5 h-5 text-yellow-500" />
                    <span>Lightning Fast</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-400">
                    <Sparkles className="w-5 h-5 text-purple-500" />
                    <span>AI Powered</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-400">
                    <Presentation className="w-5 h-5 text-blue-500" />
                    <span>Professional Slides</span>
                  </div>
                </motion.div>
              </div>

              {/* Audio Recorder Section */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
                className="bg-glass-dark rounded-3xl p-8 shadow-2xl"
              >
                <AudioRecorder onAudioReady={handleAudioReady} maxDuration={180} />
              </motion.div>

              {/* How it Works */}
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8"
              >
                {[
                  { icon: Mic, title: "Record or Upload", desc: "Speak your ideas or upload an audio file" },
                  { icon: Sparkles, title: "AI Processing", desc: "Our AI transcribes and analyzes your content" },
                  { icon: Presentation, title: "Get Slides", desc: "Download professional presentation slides" }
                ].map((step, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 + index * 0.1 }}
                    className="bg-glass-dark rounded-2xl p-6 text-center hover:shadow-glow transition-all duration-300"
                  >
                    <div className="inline-flex items-center justify-center w-16 h-16 mb-4 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl">
                      <step.icon className="w-8 h-8 text-purple-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">{step.title}</h3>
                    <p className="text-gray-400">{step.desc}</p>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          )}

          {status === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-glass-dark rounded-3xl p-12 shadow-2xl">
                <div className="text-center mb-8">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="inline-flex items-center justify-center w-20 h-20 mb-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full"
                  >
                    <Sparkles className="w-10 h-10 text-white" />
                  </motion.div>
                  <h2 className="text-3xl font-bold text-white mb-4">Processing Your Audio</h2>
                  <p className="text-gray-400 mb-8">{currentStep}</p>
                </div>
                
                <div className="relative h-4 bg-gray-800 rounded-full overflow-hidden mb-8">
                  <motion.div
                    className="absolute top-0 left-0 h-full bg-gradient-to-r from-purple-500 to-pink-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                
                <div className="mt-8 space-y-4">
                  {[
                    { step: "Upload", threshold: 10 },
                    { step: "Transcribe", threshold: 30 },
                    { step: "Generate Slides", threshold: 60 },
                    { step: "Finalize", threshold: 90 }
                  ].map((item, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center gap-4"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        progress >= item.threshold 
                          ? 'bg-gradient-to-br from-green-500 to-emerald-500' 
                          : 'bg-gray-700'
                      }`}>
                        {progress >= item.threshold ? (
                          <Check className="w-4 h-4 text-white" />
                        ) : (
                          <div className="w-2 h-2 bg-gray-500 rounded-full" />
                        )}
                      </div>
                      <span className={`${
                        progress >= item.threshold ? 'text-white' : 'text-gray-500'
                      }`}>{item.step}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {status === 'completed' && slides.length > 0 && (
            <motion.div
              key="completed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-7xl mx-auto"
            >
              <div className="text-center mb-12">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring" }}
                  className="inline-flex items-center justify-center w-20 h-20 mb-6 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full shadow-glow-lg"
                >
                  <Check className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-5xl font-bold text-white mb-4">Presentation Ready!</h2>
                <p className="text-xl text-gray-300">Your slides have been generated successfully</p>
              </div>

              <div className="bg-glass-dark rounded-3xl p-4 shadow-2xl mb-8 min-h-[85vh]">
                <SlideViewer 
                  slides={slides}
                  onExportHTML={handleExportHTML}
                  onExportPDF={handleExportPDF}
                />
              </div>

              <div className="flex justify-center gap-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleExportPDF}
                  className="px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold flex items-center gap-2 shadow-lg hover:shadow-glow transition-all"
                >
                  <Download className="w-5 h-5" />
                  Export PDF
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={resetApp}
                  className="px-8 py-4 bg-glass-dark text-white rounded-xl font-semibold flex items-center gap-2 hover:shadow-glow transition-all"
                >
                  <Sparkles className="w-5 h-5" />
                  Create Another
                </motion.button>
              </div>
            </motion.div>
          )}

          {status === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-red-500/10 border border-red-500/20 rounded-3xl p-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 mb-6 bg-red-500/20 rounded-full">
                  <X className="w-10 h-10 text-red-500" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-4">Oops! Something went wrong</h2>
                <p className="text-gray-300 mb-8">{error}</p>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={resetApp}
                  className="px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold"
                >
                  Try Again
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}