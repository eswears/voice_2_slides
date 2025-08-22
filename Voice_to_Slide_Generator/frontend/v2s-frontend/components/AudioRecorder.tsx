'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Square, Upload, Volume2, FileAudio, Sparkles, Play, RotateCcw, Check, Settings } from 'lucide-react';

interface AudioRecorderProps {
  onAudioReady: (audioBlob: Blob, fileName: string, preferences?: SlidePreferences) => void;
  maxDuration?: number;
}

interface SlidePreferences {
  backgroundColor?: string;
  theme?: string;
  numberOfSlides?: number;
  includeImages?: boolean;
  tone?: 'professional' | 'casual' | 'creative';
  additionalNotes?: string;
}

export default function AudioRecorder({ onAudioReady, maxDuration = 180 }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<{ blob: Blob; fileName: string; url: string } | null>(null);
  const [slidePreferences, setSlidePreferences] = useState<SlidePreferences>({
    theme: 'professional',
    includeImages: true,
    tone: 'professional'
  });
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animationRef = useRef<number | null>(null);

  // Store stopRecording in a ref to avoid stale closures
  const stopRecordingRef = useRef<(() => void) | null>(null);
  
  useEffect(() => {
    stopRecordingRef.current = stopRecording;
  });
  
  useEffect(() => {
    // Add keyboard shortcut for stopping (Escape key)
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isRecording && !isStopping) {
        console.log('Escape key pressed - stopping recording');
        if (stopRecordingRef.current) {
          stopRecordingRef.current();
        }
      }
    };
    
    if (isRecording) {
      window.addEventListener('keydown', handleKeyPress);
      console.log('Keyboard listener added for ESC key');
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [isRecording, isStopping]);
  
  useEffect(() => {
    // Cleanup function should only run when component unmounts
    return () => {
      console.log('Component unmounting, cleaning up resources...');
      
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch (e) {
          console.error('Error stopping recorder on unmount:', e);
        }
      }
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, []); // Empty dependency array - only run on unmount

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      streamRef.current = stream;
      
      // Set up audio context for level monitoring
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      analyserRef.current.fftSize = 256;

      // Set up media recorder - use webm which is widely supported
      // Check for supported MIME types
      const possibleTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      
      let mimeType = '';
      for (const type of possibleTypes) {
        if (MediaRecorder.isTypeSupported(type)) {
          mimeType = type;
          console.log('Using MIME type:', mimeType);
          break;
        }
      }
      
      // If no specific type is supported, let the browser choose
      if (!mimeType) {
        console.warn('No specific MIME type supported, using browser default');
        mediaRecorderRef.current = new MediaRecorder(stream);
      } else {
        mediaRecorderRef.current = new MediaRecorder(stream, {
          mimeType: mimeType
        });
      }
      
      chunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        console.log('Data available event:', event.data?.size);
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
          console.log('Chunk added, total chunks:', chunksRef.current.length);
        }
      };

      mediaRecorderRef.current.onstart = () => {
        console.log('MediaRecorder started successfully');
        console.log('State:', mediaRecorderRef.current?.state);
        console.log('MIME type:', mediaRecorderRef.current?.mimeType);
      };

      mediaRecorderRef.current.onerror = (event: any) => {
        console.error('MediaRecorder error:', event);
        alert('Recording error: ' + event.error);
      };

      mediaRecorderRef.current.onstop = () => {
        console.log('MediaRecorder onstop event fired');
        console.log('Recording stopped, chunks collected:', chunksRef.current.length);
        
        // Make sure UI is updated
        setIsRecording(false);
        setIsStopping(false);
        setRecordingTime(0);
        
        if (chunksRef.current.length === 0) {
          console.error('No audio data recorded');
          alert('No audio data was recorded. Please try again and make sure to speak for at least 1 second.');
          return;
        }
        
        // Determine format based on actual MIME type used
        const actualMimeType = mediaRecorderRef.current?.mimeType || mimeType || 'audio/webm';
        console.log('Actual MIME type used:', actualMimeType);
        
        let format = 'webm';
        let blobType = actualMimeType;
        
        if (actualMimeType.includes('mp4')) {
          format = 'mp4';
        } else if (actualMimeType.includes('ogg')) {
          format = 'ogg';
        } else if (actualMimeType.includes('webm')) {
          format = 'webm';
        }
        
        // Normalize the blob type for consistency
        if (blobType.includes(';')) {
          blobType = blobType.split(';')[0];
        }
        
        const audioBlob = new Blob(chunksRef.current, { type: blobType });
        const fileName = `recording_${Date.now()}.${format}`;
        console.log('Created audio blob:', { 
          type: blobType, 
          size: audioBlob.size, 
          fileName,
          chunks: chunksRef.current.length 
        });
        
        if (audioBlob.size === 0) {
          console.error('Audio blob is empty');
          alert('Recording failed - no audio data captured. Please try again.');
          return;
        }
        
        // Create URL for playback
        const audioUrl = URL.createObjectURL(audioBlob);
        
        // Store the recording for review
        setRecordedAudio({
          blob: audioBlob,
          fileName: fileName,
          url: audioUrl
        });
        
        // Clear the chunks for next recording
        chunksRef.current = [];
        
        // Enter review mode
        setIsReviewing(true);
      };

      // Start recording with a timeslice to ensure regular data collection
      // Use 1000ms timeslice to get data every second
      console.log('Starting MediaRecorder...');
      mediaRecorderRef.current.start(1000);
      setIsRecording(true);
      setIsStopping(false); // Make sure stopping flag is false
      setRecordingTime(0);
      console.log('Recording state set to true');

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          const newTime = prev + 1;
          // Only auto-stop if we've reached max duration
          if (newTime >= maxDuration) {
            console.log('Max duration reached, auto-stopping...');
            stopRecording();
          }
          return newTime;
        });
      }, 1000);

      // Start audio level monitoring
      monitorAudioLevel();

    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Unable to access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    console.log('Stop button clicked');
    
    // Prevent multiple stop attempts
    if (isStopping) {
      console.log('Already stopping, ignoring click');
      return;
    }
    
    setIsStopping(true);
    
    // Stop the timer immediately
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Stop animation
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    // Update UI to show we're stopping
    setAudioLevel(0);
    
    // Now stop the MediaRecorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      console.log('Stopping MediaRecorder, current state:', mediaRecorderRef.current.state);
      console.log('Chunks collected so far:', chunksRef.current.length);
      
      try {
        // Stop the MediaRecorder - this will trigger the onstop event
        mediaRecorderRef.current.stop();
        console.log('MediaRecorder.stop() called');
        
        // Stop all audio tracks to release the microphone
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => {
            track.stop();
            console.log('Audio track stopped:', track.label);
          });
          streamRef.current = null;
        }
        
        // Close audio context
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close().then(() => {
            console.log('AudioContext closed');
          }).catch(err => {
            console.error('Error closing AudioContext:', err);
          });
          audioContextRef.current = null;
        }
        
      } catch (error) {
        console.error('Error stopping MediaRecorder:', error);
        alert('Error stopping recording: ' + error);
        // If there's an error, update the UI state
        setIsRecording(false);
        setIsStopping(false);
      }
    } else if (mediaRecorderRef.current) {
      console.log('MediaRecorder not in recording state:', mediaRecorderRef.current.state);
      setIsRecording(false);
      setIsStopping(false);
    } else {
      console.log('No MediaRecorder instance found');
      setIsRecording(false);
      setIsStopping(false);
    }
  };

  const monitorAudioLevel = () => {
    if (!analyserRef.current) return;
    
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    
    const updateLevel = () => {
      if (!analyserRef.current || !isRecording) return;
      
      analyserRef.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
      setAudioLevel(average / 255);
      
      animationRef.current = requestAnimationFrame(updateLevel);
    };
    
    updateLevel();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = ['audio/mp3', 'audio/wav', 'audio/m4a', 'audio/mpeg', 'audio/mp4'];
      if (validTypes.includes(file.type) || file.name.match(/\.(mp3|wav|m4a)$/i)) {
        onAudioReady(file, file.name);
      } else {
        alert('Please select a valid audio file (MP3, WAV, or M4A)');
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && (file.type.startsWith('audio/') || file.name.match(/\.(mp3|wav|m4a)$/i))) {
      onAudioReady(file, file.name);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  // Handle continuing with recording
  const handleContinue = () => {
    if (recordedAudio) {
      // Pass recording with preferences to parent
      onAudioReady(recordedAudio.blob, recordedAudio.fileName, slidePreferences);
      
      // Clean up
      if (recordedAudio.url) {
        URL.revokeObjectURL(recordedAudio.url);
      }
      setRecordedAudio(null);
      setIsReviewing(false);
      setSlidePreferences({});
    }
  };

  // Handle redo recording
  const handleRedo = () => {
    // Clean up previous recording
    if (recordedAudio?.url) {
      URL.revokeObjectURL(recordedAudio.url);
    }
    setRecordedAudio(null);
    setIsReviewing(false);
    setSlidePreferences({});
    // Optionally auto-start new recording
    // startRecording();
  };

  // Handle recording preferences audio
  const handleRecordPreferences = async () => {
    // This could open a mini recorder for slide preferences
    // For now, we'll use a text input
    const prefs = prompt('Describe your slide preferences (e.g., "Professional blue theme with 5 slides and charts")');
    if (prefs) {
      setSlidePreferences({
        additionalNotes: prefs,
        // Parse preferences from text (this could be enhanced with AI)
        theme: prefs.includes('professional') ? 'professional' : prefs.includes('creative') ? 'creative' : 'casual',
      });
    }
  };

  // Review stage UI
  if (isReviewing && recordedAudio) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 mb-4"
          >
            <Check className="w-6 h-6 text-green-400" />
            <h2 className="text-3xl font-bold text-white">Review Your Recording</h2>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-gray-400"
          >
            Listen to your recording and customize slide preferences
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl p-8 border border-purple-500/20 mb-6"
        >
          {/* Audio Player */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Play className="w-5 h-5" />
              Your Recording
            </h3>
            <audio 
              controls 
              src={recordedAudio.url}
              className="w-full"
              style={{ filter: 'invert(0.87)' }}
            />
            <p className="text-sm text-gray-400 mt-2">
              File: {recordedAudio.fileName}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4 justify-center mb-8">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleRedo}
              className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg font-medium flex items-center gap-2 shadow-lg hover:shadow-orange-500/25"
            >
              <RotateCcw className="w-5 h-5" />
              Redo Recording
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleContinue}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-medium flex items-center gap-2 shadow-lg hover:shadow-green-500/25"
            >
              <Check className="w-5 h-5" />
              Continue to Slides
            </motion.button>
          </div>

          {/* Slide Preferences Section */}
          <div className="border-t border-gray-700 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Slide Preferences (Optional)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Theme Selection */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Theme Style</label>
                <select 
                  value={slidePreferences.tone || 'professional'}
                  onChange={(e) => setSlidePreferences({...slidePreferences, tone: e.target.value as any})}
                  className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none"
                >
                  <option value="professional">Professional</option>
                  <option value="casual">Casual</option>
                  <option value="creative">Creative</option>
                </select>
              </div>

              {/* Number of Slides */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Number of Slides</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={slidePreferences.numberOfSlides || ''}
                  onChange={(e) => setSlidePreferences({...slidePreferences, numberOfSlides: parseInt(e.target.value)})}
                  placeholder="Auto"
                  className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none"
                />
              </div>

              {/* Background Color */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Background Style</label>
                <input
                  type="text"
                  value={slidePreferences.backgroundColor || ''}
                  onChange={(e) => setSlidePreferences({...slidePreferences, backgroundColor: e.target.value})}
                  placeholder="e.g., Blue gradient"
                  className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none"
                />
              </div>

              {/* Include Images */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Include Images</label>
                <select
                  value={slidePreferences.includeImages ? 'yes' : 'no'}
                  onChange={(e) => setSlidePreferences({...slidePreferences, includeImages: e.target.value === 'yes'})}
                  className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none"
                >
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
            </div>

            {/* Additional Notes */}
            <div className="mt-4">
              <label className="text-sm text-gray-400 mb-2 block">Additional Notes</label>
              <textarea
                value={slidePreferences.additionalNotes || ''}
                onChange={(e) => setSlidePreferences({...slidePreferences, additionalNotes: e.target.value})}
                placeholder="Describe any specific requirements for your slides..."
                className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none resize-none"
                rows={3}
              />
            </div>

            {/* Record Preferences Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleRecordPreferences}
              className="mt-4 w-full px-4 py-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 text-purple-400 rounded-lg font-medium flex items-center justify-center gap-2 border border-purple-500/30 hover:border-purple-500/50"
            >
              <Mic className="w-5 h-5" />
              Record Preferences Verbally
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 mb-4"
        >
          <FileAudio className="w-6 h-6 text-purple-400" />
          <h2 className="text-3xl font-bold text-white">Capture Your Voice</h2>
        </motion.div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-gray-400"
        >
          Record up to {Math.floor(maxDuration / 60)} minutes or upload an audio file
        </motion.p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Recording Section */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl p-8 border border-purple-500/20"
        >
          <div className="text-center">
            <h3 className="text-lg font-semibold text-white mb-6 flex items-center justify-center gap-2">
              <Mic className="w-5 h-5" />
              Record Audio
            </h3>
            
            <div className="flex flex-col items-center space-y-6">
              <AnimatePresence mode="wait">
                {!isRecording ? (
                  <motion.button
                    key="start"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={startRecording}
                    className="relative w-24 h-24 bg-gradient-to-br from-red-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg hover:shadow-red-500/50 transition-all"
                  >
                    <Mic className="w-10 h-10 text-white" />
                    <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20" />
                  </motion.button>
                ) : (
                  <motion.button
                    key="stop"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    whileHover={{ scale: isStopping ? 1 : 1.1 }}
                    whileTap={{ scale: isStopping ? 1 : 0.95 }}
                    onClick={() => {
                      console.log('Stop button onClick triggered');
                      console.log('Current states:', { isRecording, isStopping });
                      console.log('MediaRecorder state:', mediaRecorderRef.current?.state);
                      if (!isStopping) {
                        stopRecording();
                      }
                    }}
                    disabled={isStopping}
                    className={`relative w-24 h-24 rounded-full flex items-center justify-center shadow-lg transition-all ${
                      isStopping 
                        ? 'bg-gradient-to-br from-gray-400 to-gray-500 cursor-not-allowed opacity-75' 
                        : 'bg-gradient-to-br from-gray-600 to-gray-700 cursor-pointer hover:from-gray-500 hover:to-gray-600'
                    }`}
                  >
                    <Square className={`w-8 h-8 ${isStopping ? 'text-gray-300' : 'text-white'}`} />
                    {!isStopping && (
                      <motion.div
                        className="absolute inset-0 rounded-full border-4 border-red-500"
                        animate={{
                          scale: [1, 1.2, 1],
                          opacity: [1, 0.5, 1],
                        }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                        }}
                      />
                    )}
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Debug button - always visible for testing */}
              {isRecording && (
                <div className="mt-4">
                  <button
                    onClick={() => {
                      console.log('Debug stop button clicked');
                      stopRecording();
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  >
                    Force Stop Recording
                  </button>
                </div>
              )}
              
              {/* Recording Status */}
              <AnimatePresence>
                {isRecording && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="w-full"
                  >
                    <div className="text-3xl font-mono text-red-400 mb-2">
                      {formatTime(recordingTime)}
                    </div>
                    {isStopping && (
                      <div className="text-sm text-yellow-400 mb-2">
                        Stopping recording...
                      </div>
                    )}
                    <div className="text-xs text-gray-400 mb-4">
                      {isStopping ? 'Processing...' : 'Press ESC or click stop button to end'}
                    </div>
                    
                    {/* Audio Level Visualizer */}
                    <div className="flex items-center gap-3 mb-2">
                      <Volume2 className="w-5 h-5 text-gray-400" />
                      <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                          animate={{ width: `${audioLevel * 100}%` }}
                          transition={{ duration: 0.1 }}
                        />
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mt-4">
                      <motion.div
                        className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${(recordingTime / maxDuration) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {maxDuration - recordingTime}s remaining
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* Upload Section */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 rounded-2xl p-8 border border-blue-500/20"
        >
          <div className="text-center h-full flex flex-col">
            <h3 className="text-lg font-semibold text-white mb-6 flex items-center justify-center gap-2">
              <Upload className="w-5 h-5" />
              Upload File
            </h3>
            
            <div
              className={`flex-1 relative border-2 border-dashed rounded-xl transition-all ${
                isDragging 
                  ? 'border-blue-500 bg-blue-500/10' 
                  : 'border-gray-600 hover:border-gray-500'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <input
                type="file"
                accept=".mp3,.wav,.m4a,audio/*"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isRecording}
              />
              
              <div className="flex flex-col items-center justify-center h-full p-6">
                <motion.div
                  animate={{
                    y: isDragging ? -10 : 0,
                    scale: isDragging ? 1.1 : 1,
                  }}
                  className="mb-4"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500/20 to-indigo-500/20 rounded-xl flex items-center justify-center">
                    <Upload className="w-8 h-8 text-blue-400" />
                  </div>
                </motion.div>
                
                <p className="text-white font-medium mb-2">
                  Drop your audio file here
                </p>
                <p className="text-gray-400 text-sm mb-4">
                  or click to browse
                </p>
                
                <div className="flex flex-wrap gap-2 justify-center">
                  {['MP3', 'WAV', 'M4A'].map((format) => (
                    <span
                      key={format}
                      className="px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-400"
                    >
                      {format}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-8 text-center"
      >
        <div className="inline-flex items-center gap-2 text-gray-400 text-sm">
          <Sparkles className="w-4 h-4 text-yellow-500" />
          <span>Pro tip: Speak clearly and avoid background noise for best results</span>
        </div>
      </motion.div>
    </div>
  );
}