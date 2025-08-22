import jsPDF from 'jspdf';
import { Slide } from '@/components/SlideViewer';

export const exportToHTML = (slides: Slide[], title: string = 'Presentation') => {
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background: #f8fafc;
        }
        .presentation-container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
        }
        .slide {
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            margin-bottom: 30px;
            overflow: hidden;
            page-break-inside: avoid;
        }
        .slide-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .slide-title {
            font-size: 2.5rem;
            font-weight: bold;
            margin: 0;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }
        .slide-content {
            padding: 40px;
        }
        .bullet-point {
            display: flex;
            align-items: flex-start;
            margin-bottom: 20px;
            font-size: 1.2rem;
        }
        .bullet {
            width: 8px;
            height: 8px;
            background: #3b82f6;
            border-radius: 50%;
            margin-right: 16px;
            margin-top: 8px;
            flex-shrink: 0;
        }
        .speaker-notes {
            background: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 20px;
            margin-top: 20px;
            border-radius: 0 8px 8px 0;
        }
        .speaker-notes-title {
            font-weight: bold;
            color: #92400e;
            margin-bottom: 10px;
        }
        .speaker-notes-content {
            color: #78350f;
            font-style: italic;
        }
        .slide-number {
            position: absolute;
            top: 10px;
            right: 20px;
            background: rgba(0, 0, 0, 0.2);
            color: white;
            padding: 5px 10px;
            border-radius: 15px;
            font-size: 0.9rem;
        }
        .navigation {
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: white;
            border-radius: 30px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            padding: 10px 20px;
            display: flex;
            gap: 10px;
            z-index: 1000;
        }
        .nav-button {
            background: #3b82f6;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 0.9rem;
            transition: all 0.2s;
        }
        .nav-button:hover {
            background: #2563eb;
            transform: translateY(-1px);
        }
        .nav-button:disabled {
            background: #d1d5db;
            cursor: not-allowed;
            transform: none;
        }
        @media print {
            .navigation { display: none; }
            .slide { margin-bottom: 0; page-break-after: always; }
            .slide:last-child { page-break-after: auto; }
        }
        @media (max-width: 768px) {
            .presentation-container { padding: 10px; }
            .slide-header { padding: 20px; }
            .slide-title { font-size: 2rem; }
            .slide-content { padding: 20px; }
            .bullet-point { font-size: 1rem; }
        }
    </style>
</head>
<body>
    <div class="presentation-container">
        <h1 style="text-align: center; color: #1f2937; margin-bottom: 40px; font-size: 3rem;">
            ${title}
        </h1>
        
        ${slides.map((slide, index) => `
        <div class="slide" id="slide-${index + 1}">
            <div class="slide-header">
                <div class="slide-number">${index + 1} / ${slides.length}</div>
                <h2 class="slide-title">${slide.title}</h2>
            </div>
            <div class="slide-content">
                ${slide.content.map(point => `
                <div class="bullet-point">
                    <div class="bullet"></div>
                    <div>${point}</div>
                </div>
                `).join('')}
                
                ${slide.speakerNotes ? `
                <div class="speaker-notes">
                    <div class="speaker-notes-title">Speaker Notes:</div>
                    <div class="speaker-notes-content">${slide.speakerNotes}</div>
                </div>
                ` : ''}
            </div>
        </div>
        `).join('')}
    </div>

    <div class="navigation">
        <button class="nav-button" onclick="previousSlide()">← Previous</button>
        <button class="nav-button" onclick="nextSlide()">Next →</button>
        <button class="nav-button" onclick="window.print()">Print</button>
    </div>

    <script>
        let currentSlide = 1;
        const totalSlides = ${slides.length};

        function showSlide(n) {
            const slides = document.querySelectorAll('.slide');
            slides.forEach((slide, index) => {
                slide.style.display = (index + 1 === n) ? 'block' : 'none';
            });
            
            document.querySelector('.nav-button').disabled = (n === 1);
            document.querySelectorAll('.nav-button')[1].disabled = (n === totalSlides);
        }

        function nextSlide() {
            if (currentSlide < totalSlides) {
                currentSlide++;
                showSlide(currentSlide);
            }
        }

        function previousSlide() {
            if (currentSlide > 1) {
                currentSlide--;
                showSlide(currentSlide);
            }
        }

        // Initialize
        showSlide(1);

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === ' ') nextSlide();
            if (e.key === 'ArrowLeft') previousSlide();
        });
    </script>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const exportToPDF = (slides: Slide[], title: string = 'Presentation') => {
  const pdf = new jsPDF('l', 'mm', 'a4'); // Landscape orientation
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;

  // Define gradient color schemes matching SlideViewer
  const colorSchemes = [
    { bg1: '#0c1445', bg2: '#2d4a66', accent: '#7877c6', text: '#ffffff' }, // Deep ocean
    { bg1: '#1a0b2e', bg2: '#533483', accent: '#a855f7', text: '#ffffff' }, // Purple cosmic
    { bg1: '#064e3b', bg2: '#059669', accent: '#34d399', text: '#ffffff' }, // Emerald forest
    { bg1: '#7c2d12', bg2: '#f59e0b', accent: '#fbbf24', text: '#ffffff' }, // Sunset
    { bg1: '#0f172a', bg2: '#475569', accent: '#3b82f6', text: '#ffffff' }, // Arctic aurora
    { bg1: '#1a1a2e', bg2: '#0f3460', accent: '#00ff7f', text: '#ffffff' }  // Digital matrix
  ];

  // Helper function to convert hex to RGB
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  };

  slides.forEach((slide, index) => {
    if (index > 0) {
      pdf.addPage();
    }

    const scheme = colorSchemes[index % colorSchemes.length];
    const bg1 = hexToRgb(scheme.bg1);
    const bg2 = hexToRgb(scheme.bg2);
    const accent = hexToRgb(scheme.accent);

    // Draw full page dark background - FIRST LAYER
    pdf.setFillColor(bg1.r, bg1.g, bg1.b);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    // Add gradient effect with second color - SECOND LAYER
    // Top gradient
    for (let i = 0; i < 50; i++) {
      const alpha = 1 - (i / 50);
      const r = Math.floor(bg2.r * alpha + bg1.r * (1 - alpha));
      const g = Math.floor(bg2.g * alpha + bg1.g * (1 - alpha));
      const b = Math.floor(bg2.b * alpha + bg1.b * (1 - alpha));
      pdf.setFillColor(r, g, b);
      pdf.rect(0, i * (pageHeight / 100), pageWidth, pageHeight / 100, 'F');
    }

    // Slide number in top right corner
    pdf.setFontSize(12);
    pdf.setTextColor(255, 255, 255);
    pdf.text(`${index + 1} / ${slides.length}`, pageWidth - margin, 15);

    // Title - Large and bold white text
    pdf.setFontSize(36);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    const titleLines = pdf.splitTextToSize(slide.title, contentWidth);
    const titleY = 40;
    pdf.text(titleLines, margin, titleY);

    // Content area
    let currentY = titleY + (titleLines.length * 14) + 20;
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'normal');

    slide.content.forEach((point, pointIndex) => {
      if (currentY > pageHeight - margin - 40) return; // Prevent overflow

      // Colored bullet point
      pdf.setFillColor(accent.r, accent.g, accent.b);
      pdf.circle(margin + 5, currentY - 4, 3, 'F');

      // White content text
      pdf.setTextColor(255, 255, 255);
      const textLines = pdf.splitTextToSize(point, contentWidth - 20);
      pdf.text(textLines, margin + 15, currentY);
      currentY += textLines.length * 8 + 12;
    });

    // Speaker notes section
    if (slide.speakerNotes && currentY < pageHeight - margin - 25) {
      currentY += 10;
      
      // Dark gray background for notes
      pdf.setFillColor(30, 30, 30);
      const notesHeight = Math.min(35, pageHeight - currentY - margin + 5);
      pdf.rect(margin - 5, currentY - 8, contentWidth + 10, notesHeight, 'F');
      
      // Accent border on left
      pdf.setFillColor(accent.r, accent.g, accent.b);
      pdf.rect(margin - 5, currentY - 8, 3, notesHeight, 'F');
      
      // Notes title
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(200, 200, 200);
      pdf.text('Speaker Notes:', margin + 2, currentY);
      
      // Notes content
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(180, 180, 180);
      const notesLines = pdf.splitTextToSize(slide.speakerNotes, contentWidth - 10);
      pdf.text(notesLines, margin + 2, currentY + 8);
    }
  });

  pdf.save(`${title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
};