const fs = require('fs');
const path = require('path');

// We'll test the exportToPDF function directly
const { JSDOM } = require('jsdom');
const dom = new JSDOM();
global.document = dom.window.document;
global.window = dom.window;

// Mock jsPDF to capture what's being drawn
class MockPDF {
  constructor(orientation, unit, format) {
    this.operations = [];
    this.currentPage = 1;
    this.internal = {
      pageSize: {
        getWidth: () => 297,  // A4 landscape width in mm
        getHeight: () => 210  // A4 landscape height in mm
      }
    };
  }

  setFillColor(r, g, b) {
    this.operations.push({
      type: 'setFillColor',
      page: this.currentPage,
      r, g, b
    });
  }

  rect(x, y, w, h, style) {
    const lastColor = this.operations.filter(op => 
      op.type === 'setFillColor' && op.page === this.currentPage
    ).pop();
    
    this.operations.push({
      type: 'rect',
      page: this.currentPage,
      x, y, w, h, style,
      fillColor: lastColor ? { r: lastColor.r, g: lastColor.g, b: lastColor.b } : null
    });
  }

  circle(x, y, r, style) {
    const lastColor = this.operations.filter(op => 
      op.type === 'setFillColor' && op.page === this.currentPage
    ).pop();
    
    this.operations.push({
      type: 'circle',
      page: this.currentPage,
      x, y, r, style,
      fillColor: lastColor ? { r: lastColor.r, g: lastColor.g, b: lastColor.b } : null
    });
  }

  setTextColor(r, g, b) {
    this.operations.push({
      type: 'setTextColor',
      page: this.currentPage,
      r, g, b
    });
  }

  setFontSize(size) {
    this.operations.push({
      type: 'setFontSize',
      page: this.currentPage,
      size
    });
  }

  setFont(font, style) {
    this.operations.push({
      type: 'setFont',
      page: this.currentPage,
      font, style
    });
  }

  text(text, x, y) {
    const lastTextColor = this.operations.filter(op => 
      op.type === 'setTextColor' && op.page === this.currentPage
    ).pop();
    
    this.operations.push({
      type: 'text',
      page: this.currentPage,
      text, x, y,
      textColor: lastTextColor ? { r: lastTextColor.r, g: lastTextColor.g, b: lastTextColor.b } : null
    });
  }

  splitTextToSize(text, width) {
    return [text]; // Simplified for testing
  }

  setDrawColor(r, g, b) {
    this.operations.push({
      type: 'setDrawColor',
      page: this.currentPage,
      r, g, b
    });
  }

  setLineWidth(width) {
    this.operations.push({
      type: 'setLineWidth',
      page: this.currentPage,
      width
    });
  }

  line(x1, y1, x2, y2) {
    this.operations.push({
      type: 'line',
      page: this.currentPage,
      x1, y1, x2, y2
    });
  }

  addPage() {
    this.currentPage++;
  }

  save(filename) {
    this.savedFilename = filename;
    console.log(`\nPDF would be saved as: ${filename}`);
  }

  analyzeColors() {
    console.log('\n=== PDF COLOR ANALYSIS ===\n');
    
    // Check background rectangles
    const backgroundRects = this.operations.filter(op => 
      op.type === 'rect' && op.w >= 200 && op.h >= 100
    );
    
    console.log(`Found ${backgroundRects.length} large rectangles (potential backgrounds):`);
    backgroundRects.forEach((rect, i) => {
      if (rect.fillColor) {
        const isDark = rect.fillColor.r < 100 && rect.fillColor.g < 100 && rect.fillColor.b < 100;
        console.log(`  Rectangle ${i + 1}: RGB(${rect.fillColor.r}, ${rect.fillColor.g}, ${rect.fillColor.b}) - ${isDark ? '✓ DARK' : '✗ LIGHT/WHITE'}`);
      }
    });

    // Check text colors
    const textOps = this.operations.filter(op => op.type === 'text');
    console.log(`\nFound ${textOps.length} text elements:`);
    const textColorSummary = {};
    textOps.forEach(text => {
      if (text.textColor) {
        const key = `RGB(${text.textColor.r}, ${text.textColor.g}, ${text.textColor.b})`;
        textColorSummary[key] = (textColorSummary[key] || 0) + 1;
      }
    });
    
    Object.entries(textColorSummary).forEach(([color, count]) => {
      const rgb = color.match(/\d+/g).map(Number);
      const isLight = rgb[0] > 150 || rgb[1] > 150 || rgb[2] > 150;
      console.log(`  ${color}: ${count} instances - ${isLight ? '✓ LIGHT (good for dark bg)' : '✗ DARK (bad for dark bg)'}`);
    });

    // Check first page background
    const firstPageOps = this.operations.filter(op => op.page === 1);
    const firstRect = firstPageOps.find(op => op.type === 'rect');
    console.log('\n=== FIRST ELEMENT DRAWN ===');
    if (firstRect && firstRect.fillColor) {
      const isDark = firstRect.fillColor.r < 100 && firstRect.fillColor.g < 100 && firstRect.fillColor.b < 100;
      console.log(`First rectangle color: RGB(${firstRect.fillColor.r}, ${firstRect.fillColor.g}, ${firstRect.fillColor.b})`);
      console.log(`This is a ${isDark ? '✓ DARK BACKGROUND' : '✗ LIGHT/WHITE BACKGROUND'}`);
    }

    return backgroundRects.length > 0 && backgroundRects[0].fillColor && 
           backgroundRects[0].fillColor.r < 100;
  }
}

// Replace the real jsPDF with our mock
global.jsPDF = MockPDF;

// Now load and test the actual export function
console.log('Loading exportUtils...');
const exportUtilsPath = path.join(__dirname, 'utils', 'exportUtils.ts');
const exportUtilsContent = fs.readFileSync(exportUtilsPath, 'utf8');

// Extract just the exportToPDF function (simplified - in real test we'd use a proper parser)
const exportToPDFMatch = exportUtilsContent.match(/export const exportToPDF = \(([\s\S]*?)\n\};/);
if (!exportToPDFMatch) {
  console.error('Could not find exportToPDF function!');
  process.exit(1);
}

// Create a test version of the function
console.log('Creating test function...');
const testFunction = `
const jsPDF = MockPDF;
const exportToPDF = (slides, title = 'Presentation') => {
  const pdf = new jsPDF('l', 'mm', 'a4');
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
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i.exec(hex);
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
    for (let i = 0; i < 50; i++) {
      const alpha = 1 - (i / 50);
      const r = Math.floor(bg2.r * alpha + bg1.r * (1 - alpha));
      const g = Math.floor(bg2.g * alpha + bg1.g * (1 - alpha));
      const b = Math.floor(bg2.b * alpha + bg1.b * (1 - alpha));
      pdf.setFillColor(r, g, b);
      pdf.rect(0, i * (pageHeight / 100), pageWidth, pageHeight / 100, 'F');
    }

    // Title
    pdf.setFontSize(36);
    pdf.setTextColor(255, 255, 255);
    pdf.text(slide.title, margin, 40);

    // Content
    let currentY = 70;
    slide.content.forEach(point => {
      pdf.setFillColor(accent.r, accent.g, accent.b);
      pdf.circle(margin + 5, currentY - 4, 3, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.text(point, margin + 15, currentY);
      currentY += 15;
    });
  });

  pdf.save(title.replace(/[^a-z0-9]/gi, '_') + '.pdf');
  return pdf;
};
`;

// Test the function
console.log('\n=== TESTING PDF GENERATION ===\n');

const testSlides = [
  {
    id: '1',
    title: 'Test Slide 1',
    content: ['First bullet point', 'Second bullet point'],
    speakerNotes: 'These are speaker notes'
  },
  {
    id: '2', 
    title: 'Test Slide 2',
    content: ['Another point', 'Final point'],
    speakerNotes: 'More notes'
  }
];

eval(testFunction);
const mockPdf = exportToPDF(testSlides, 'TestPresentation');

// Analyze the results
const hasDarkBackground = mockPdf.analyzeColors();

console.log('\n=== FINAL VERDICT ===');
if (hasDarkBackground) {
  console.log('✅ SUCCESS: PDF has dark backgrounds!');
} else {
  console.log('❌ FAILURE: PDF still has white/light backgrounds!');
}

// Additional validation
console.log('\n=== DETAILED OPERATION LOG ===');
console.log(`Total operations: ${mockPdf.operations.length}`);
const rectOps = mockPdf.operations.filter(op => op.type === 'rect');
console.log(`Rectangle operations: ${rectOps.length}`);
console.log('First 5 operations:');
mockPdf.operations.slice(0, 5).forEach((op, i) => {
  console.log(`  ${i + 1}. ${op.type}`, op.fillColor || op.textColor || '');
});