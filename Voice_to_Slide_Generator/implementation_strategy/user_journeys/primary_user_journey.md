# Voice-to-Slide Generator - Primary User Journey

## User Persona
**Target User:** Business professional, educator, or presenter who needs to quickly create slide decks from spoken content
- **Technical Level:** Basic to intermediate
- **Use Case:** Converting voice ideas into professional presentations
- **Time Constraint:** Needs rapid slide generation (3-minute input → 5+ slide output)

## Primary User Journey: Voice-to-Presentation Flow

### 1. Landing & Setup (30 seconds)
**User Goal:** Access the application and understand how to use it
- **Action:** User navigates to the web application
- **System:** Display clean, intuitive landing page with clear instructions
- **UI Elements:**
  - Welcome message explaining the 3-minute voice → slide deck process
  - Two primary input options prominently displayed
  - Progress indicator showing the process steps
- **Success Criteria:** User understands they can either upload or record audio

### 2. Audio Input Selection (15 seconds)
**User Goal:** Choose how to provide their spoken content
- **Option A - Upload Audio File:**
  - User clicks "Upload Audio File" button
  - File picker opens (supports MP3, WAV, M4A formats)
  - User selects their pre-recorded 3-minute audio file
  - System validates file format and duration
- **Option B - Record Live Audio:**
  - User clicks "Record Audio" button
  - Browser requests microphone permission
  - Recording interface appears with timer (max 3 minutes)
  - User speaks their presentation content
  - User stops recording when finished

### 3. Audio Processing Phase (45-90 seconds)
**User Goal:** Wait for system to process their audio into text
- **System Actions:**
  - Upload audio file to secure storage
  - Send audio to OpenAI Whisper for transcription
  - Display processing status with progress indicators
- **UI Feedback:**
  - Loading spinner with "Transcribing your audio..." message
  - Estimated time remaining
  - Progress bar showing transcription completion
- **User Experience:** 
  - Clear indication that processing is happening
  - Option to cancel and try again if needed

### 4. Content Generation Phase (60-120 seconds)
**User Goal:** Wait for AI to create slide content from their transcription
- **System Actions:**
  - Send transcribed text to Claude Sonnet 4
  - Generate structured slide content (minimum 5 slides)
  - Create speaker notes for each slide
  - Format content for presentation display
- **UI Feedback:**
  - "Generating your slides..." with progress indication
  - Preview of slides as they're created (optional)
  - Estimated completion time

### 5. Slide Preview & Review (60-180 seconds)
**User Goal:** Review generated slides and make any necessary adjustments
- **System Display:**
  - Full slide deck preview with navigation
  - Each slide shows title, content, and speaker notes
  - Slide counter (1 of X format)
- **User Actions:**
  - Navigate through slides using arrow keys or buttons
  - Review content quality and relevance
  - Identify any needed corrections
- **UI Elements:**
  - Previous/Next slide navigation
  - Slide thumbnail overview panel
  - Edit options for each slide (future enhancement)

### 6. Export Selection (15 seconds)
**User Goal:** Choose output format for their presentation
- **Export Options:**
  - HTML Presentation (for web viewing/sharing)
  - PDF Download (for printing/offline use)
- **User Actions:**
  - Select preferred export format
  - Click export/download button
- **System Actions:**
  - Generate selected format
  - Initiate download or display shareable link

### 7. Download & Completion (15 seconds)
**User Goal:** Obtain their finished presentation
- **HTML Export:**
  - System generates shareable web link
  - User can view, present, or share URL
- **PDF Export:**
  - System generates PDF file
  - Browser initiates download
  - User saves file to desired location
- **Success Indication:**
  - Confirmation message with download/link details
  - Option to create another presentation

## Alternative User Journeys

### Error Recovery Journey
**Scenario:** Audio processing fails or produces poor results
1. System displays clear error message with specific cause
2. User offered options to:
   - Try uploading different audio file
   - Record new audio with tips for better quality
   - Contact support (if available)
3. User can restart process without losing progress context

### Quick Re-generation Journey
**Scenario:** User wants to modify or regenerate slides
1. User clicks "Generate Again" button
2. System re-processes same audio with different AI prompt
3. New slide set generated with alternative content structure
4. User can compare versions and choose preferred output

## Technical User Journey Requirements

### Performance Expectations
- **Total Time:** 3-5 minutes from audio input to final export
- **Audio Upload:** < 30 seconds for 3-minute file
- **Transcription:** < 90 seconds for 3-minute audio
- **Slide Generation:** < 2 minutes for 5+ slides
- **Export Generation:** < 15 seconds

### Quality Expectations
- **Transcription Accuracy:** > 95% for clear speech
- **Slide Content:** Minimum 5 slides with logical flow
- **Speaker Notes:** Relevant talking points for each slide
- **Format Quality:** Professional appearance in both HTML and PDF

### User Experience Requirements
- **Zero Configuration:** No user setup or account creation required
- **Error Handling:** Clear, actionable error messages
- **Progress Feedback:** Always show what's happening and time remaining
- **Mobile Friendly:** Responsive design for tablet/phone use
- **Accessibility:** Screen reader compatible, keyboard navigation

## Success Metrics
- **Completion Rate:** > 90% of users complete full journey
- **Time to Value:** < 5 minutes total process time
- **User Satisfaction:** Quality slides that meet user needs
- **Error Rate:** < 5% failed processing attempts
- **Format Usage:** Both HTML and PDF exports are used

---
**Parent Documents:** [../status_master.md](../status_master.md) | [README.md](README.md)