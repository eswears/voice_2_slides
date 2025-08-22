'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Download, FileText, 
  Presentation, Maximize2, Grid, StickyNote,
  Play, Pause, SkipForward, SkipBack
} from 'lucide-react';

export interface Slide {
  id: string;
  title: string;
  content: string[];
  speakerNotes: string;
}

interface SlideViewerProps {
  slides: Slide[];
  onExportHTML: () => void;
  onExportPDF: () => void;
}

export default function SlideViewer({ slides, onExportHTML, onExportPDF }: SlideViewerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');

  // Creative background patterns for slides
  const getSlideBackground = (slideIndex: number) => {
    const backgrounds = [
      // Deep ocean gradient with floating particles
      'linear-gradient(135deg, #0c1445 0%, #1a2744 50%, #2d4a66 100%), radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.2) 0%, transparent 50%), radial-gradient(circle at 40% 80%, rgba(120, 219, 255, 0.2) 0%, transparent 50%)',
      
      // Purple cosmic nebula
      'linear-gradient(135deg, #1a0b2e 0%, #16213e 30%, #0f3460 70%, #533483 100%), radial-gradient(circle at 30% 40%, rgba(168, 85, 247, 0.4) 0%, transparent 40%), radial-gradient(circle at 70% 60%, rgba(236, 72, 153, 0.3) 0%, transparent 50%)',
      
      // Emerald forest depths  
      'linear-gradient(135deg, #064e3b 0%, #065f46 30%, #047857 60%, #059669 100%), radial-gradient(circle at 25% 25%, rgba(52, 211, 153, 0.3) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(16, 185, 129, 0.2) 0%, transparent 40%)',
      
      // Sunset horizon
      'linear-gradient(135deg, #7c2d12 0%, #dc2626 25%, #ea580c 50%, #f59e0b 75%, #eab308 100%), radial-gradient(circle at 50% 100%, rgba(251, 191, 36, 0.3) 0%, transparent 70%)',
      
      // Arctic aurora 
      'linear-gradient(135deg, #0f172a 0%, #1e293b 30%, #334155 60%, #475569 100%), radial-gradient(ellipse at 50% 0%, rgba(34, 197, 94, 0.3) 0%, transparent 50%), radial-gradient(ellipse at 30% 20%, rgba(59, 130, 246, 0.2) 0%, transparent 40%)',
      
      // Digital matrix
      'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%), repeating-linear-gradient(90deg, transparent, rgba(0, 255, 127, 0.1) 2px, transparent 4px), repeating-linear-gradient(0deg, transparent, rgba(0, 255, 127, 0.05) 2px, transparent 4px)',
    ];
    
    return backgrounds[slideIndex % backgrounds.length];
  };

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (viewMode === 'grid') return;
      
      switch(e.key) {
        case 'ArrowLeft':
          prevSlide();
          break;
        case 'ArrowRight':
          nextSlide();
          break;
        case ' ':
          e.preventDefault();
          setIsAutoPlay(!isAutoPlay);
          break;
        case 'f':
          setIsFullscreen(!isFullscreen);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentSlide, isAutoPlay, isFullscreen, viewMode]);

  useEffect(() => {
    if (isAutoPlay) {
      const timer = setTimeout(() => {
        if (currentSlide < slides.length - 1) {
          nextSlide();
        } else {
          setIsAutoPlay(false);
        }
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [currentSlide, isAutoPlay, slides.length]);

  if (!slides || slides.length === 0) {
    return (
      <div className="w-full p-12 bg-glass-dark rounded-3xl">
        <div className="text-center">
          <Presentation className="w-16 h-16 mx-auto mb-4 text-gray-500" />
          <p className="text-gray-400">No slides to display</p>
        </div>
      </div>
    );
  }

  const nextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    setViewMode('single');
  };

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    })
  };

  return (
    <div className={`w-full ${isFullscreen ? 'fixed inset-0 z-50 bg-slate-900 p-8' : ''}`}>
      {/* Header Controls */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center mb-6"
      >
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-white">Your Presentation</h2>
          <span className="px-3 py-1 bg-purple-500/20 rounded-full text-purple-400 text-sm">
            {slides.length} slides
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="bg-glass-dark rounded-lg p-1 flex">
            <button
              onClick={() => setViewMode('single')}
              className={`px-3 py-2 rounded transition-all ${
                viewMode === 'single' 
                  ? 'bg-purple-500 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Presentation className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 rounded transition-all ${
                viewMode === 'grid' 
                  ? 'bg-purple-500 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`p-2 rounded-lg transition-all ${
              showNotes 
                ? 'bg-purple-500 text-white' 
                : 'bg-glass-dark text-gray-400 hover:text-white'
            }`}
          >
            <StickyNote className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 bg-glass-dark text-gray-400 hover:text-white rounded-lg transition-all"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          {/* Export Buttons */}
          <div className="bg-glass-dark rounded-lg p-1 flex">
            <button
              onClick={onExportHTML}
              className="px-3 py-2 text-gray-400 hover:text-white rounded transition-all flex items-center gap-2"
              title="Export as HTML"
            >
              <FileText className="w-4 h-4" />
              <span className="text-xs">HTML</span>
            </button>
            <button
              onClick={onExportPDF}
              className="px-3 py-2 text-gray-400 hover:text-white rounded transition-all flex items-center gap-2"
              title="Export as PDF"
            >
              <Download className="w-4 h-4" />
              <span className="text-xs">PDF</span>
            </button>
          </div>
        </div>
      </motion.div>

      {viewMode === 'single' ? (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* Slide Thumbnails */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="xl:col-span-1 space-y-2 max-h-[80vh] overflow-y-auto pr-2"
          >
            {slides.map((slide, index) => (
              <motion.button
                key={slide.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => goToSlide(index)}
                className={`w-full p-3 text-left rounded-xl transition-all ${
                  currentSlide === index
                    ? 'bg-gradient-to-r from-purple-500/30 to-pink-500/30 border border-purple-500/50'
                    : 'bg-glass-dark hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-mono ${
                    currentSlide === index ? 'text-purple-400' : 'text-gray-500'
                  }`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="flex-1">
                    <div className="font-medium text-sm text-white truncate">
                      {slide.title}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {slide.content.length} points
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </motion.div>

          {/* Main Slide Display */}
          <div className="xl:col-span-4">
            <div className="relative">
              <AnimatePresence initial={false} custom={currentSlide} mode="wait">
                <motion.div
                  key={currentSlide}
                  custom={currentSlide}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    x: { type: "spring", stiffness: 300, damping: 30 },
                    opacity: { duration: 0.2 }
                  }}
                  className="relative overflow-hidden rounded-3xl p-16 min-h-[70vh] shadow-2xl border border-white/10"
                  style={{
                    background: getSlideBackground(currentSlide)
                  }}
                >
                  {/* Subtle overlay for text readability */}
                  <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" />
                  
                  {/* Content */}
                  <div className="relative z-10">
                    <motion.h1 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-5xl lg:text-6xl font-bold mb-12 text-white drop-shadow-2xl leading-tight"
                      style={{
                        textShadow: '2px 2px 4px rgba(0,0,0,0.8), 0 0 20px rgba(255,255,255,0.3)'
                      }}
                    >
                      {slides[currentSlide].title}
                    </motion.h1>
                    
                    <div className="space-y-8">
                      {slides[currentSlide].content.map((point, index) => (
                        <motion.div 
                          key={index}
                          initial={{ opacity: 0, x: -30 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 + index * 0.15 }}
                          className="flex items-start gap-6"
                        >
                          <div className="flex-shrink-0 mt-3">
                            <div className="w-4 h-4 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full shadow-lg animate-pulse" />
                          </div>
                          <p className="text-2xl lg:text-3xl text-white leading-relaxed drop-shadow-lg font-light"
                             style={{
                               textShadow: '1px 1px 3px rgba(0,0,0,0.8)'
                             }}>
                            {point}
                          </p>
                        </motion.div>
                      ))}
                    </div>
                    
                    {/* Decorative elements */}
                    <motion.div 
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.8 }}
                      className="absolute top-8 right-8 w-32 h-32 bg-gradient-to-br from-white/10 to-white/5 rounded-full blur-2xl"
                    />
                    <motion.div 
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 1.0 }}
                      className="absolute bottom-8 left-8 w-24 h-24 bg-gradient-to-br from-cyan-400/20 to-blue-500/20 rounded-full blur-xl"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Navigation Overlay */}
              <button
                onClick={prevSlide}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 backdrop-blur text-white rounded-full flex items-center justify-center hover:bg-black/70 transition-all"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={nextSlide}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 backdrop-blur text-white rounded-full flex items-center justify-center hover:bg-black/70 transition-all"
              >
                <ChevronRight className="w-6 h-6" />
              </button>

              {/* Slide Progress */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                {slides.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToSlide(index)}
                    className={`h-2 rounded-full transition-all ${
                      index === currentSlide 
                        ? 'w-8 bg-gradient-to-r from-purple-500 to-pink-500' 
                        : 'w-2 bg-gray-600 hover:bg-gray-500'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Playback Controls */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-6 flex items-center justify-center gap-4"
            >
              <button
                onClick={() => goToSlide(0)}
                className="p-2 bg-glass-dark text-gray-400 hover:text-white rounded-lg transition-all"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              
              <button
                onClick={() => setIsAutoPlay(!isAutoPlay)}
                className={`p-3 rounded-lg transition-all ${
                  isAutoPlay 
                    ? 'bg-purple-500 text-white' 
                    : 'bg-glass-dark text-gray-400 hover:text-white'
                }`}
              >
                {isAutoPlay ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
              </button>
              
              <button
                onClick={() => goToSlide(slides.length - 1)}
                className="p-2 bg-glass-dark text-gray-400 hover:text-white rounded-lg transition-all"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </motion.div>

            {/* Speaker Notes */}
            <AnimatePresence>
              {showNotes && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-6 overflow-hidden"
                >
                  <div className="p-6 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl border border-yellow-500/20">
                    <h4 className="font-semibold text-yellow-400 mb-3 flex items-center gap-2">
                      <StickyNote className="w-4 h-4" />
                      Speaker Notes
                    </h4>
                    <p className="text-gray-300 leading-relaxed">
                      {slides[currentSlide].speakerNotes || 'No speaker notes for this slide.'}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ) : (
        /* Grid View */
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {slides.map((slide, index) => (
            <motion.button
              key={slide.id}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => goToSlide(index)}
              className="relative rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all overflow-hidden"
            >
              <div 
                className="aspect-video rounded-xl p-6 mb-4 relative overflow-hidden"
                style={{
                  background: getSlideBackground(index)
                }}
              >
                <div className="absolute inset-0 bg-black/30" />
                <div className="relative z-10">
                  <h3 className="text-lg font-bold text-white truncate mb-3 drop-shadow-lg">{slide.title}</h3>
                  <div className="space-y-2">
                    {slide.content.slice(0, 2).map((point, i) => (
                      <p key={i} className="text-sm text-white/80 truncate drop-shadow">• {point}</p>
                    ))}
                    {slide.content.length > 2 && (
                      <p className="text-sm text-white/60">+{slide.content.length - 2} more points</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-center">
                <span className="text-sm text-gray-400 font-medium">Slide {index + 1}</span>
              </div>
            </motion.button>
          ))}
        </motion.div>
      )}

      {/* Keyboard Shortcuts Help */}
      {!isFullscreen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 text-center text-sm text-gray-500"
        >
          <span className="inline-flex items-center gap-4">
            <span>← → Navigate</span>
            <span>Space Autoplay</span>
            <span>F Fullscreen</span>
          </span>
        </motion.div>
      )}
    </div>
  );
}