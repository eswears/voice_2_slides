# AI Coding Agent Coordination Guide

## Overview
This folder contains coordination files for multiple AI coding agents working in parallel on the Voice-to-Slide Generator project. Each agent has a dedicated communication file to avoid conflicts and enable synchronized development.

## Agent Assignments

### Agent-1: Audio-Backend Specialist
- **File:** `agent-1-audio-backend.md`
- **Responsibilities:** 
  - Audio upload/recording system
  - File handling and validation
  - Supabase integration
  - Backend API structure
  - Deployment configuration

### Agent-2: Speech-AI Specialist  
- **File:** `agent-2-speech-ai.md`
- **Responsibilities:**
  - OpenAI Whisper integration
  - Voice-to-text processing
  - Audio preprocessing
  - Speech API endpoints
  - Text validation and cleaning

### Agent-3: Content-AI Specialist
- **File:** `agent-3-content-ai.md` 
- **Responsibilities:**
  - Claude Sonnet 4 integration
  - Slide content generation
  - Content structure algorithms
  - Speaker notes generation
  - AI prompt engineering

### Agent-4: Frontend-UI Specialist
- **File:** `agent-4-frontend-ui.md`
- **Responsibilities:**
  - React/Next.js components
  - User interface design
  - Presentation display
  - PDF export functionality
  - State management

## Communication Protocol

### File Naming Convention
Each agent ONLY writes to their assigned file:
- `agent-1-audio-backend.md`
- `agent-2-speech-ai.md` 
- `agent-3-content-ai.md`
- `agent-4-frontend-ui.md`

### Message Format
When updating your file, use this format:

```markdown
## [TIMESTAMP] - Agent-X Update

### Current Status
- [ ] Task 1 description
- [x] Task 2 description (completed)
- [ ] Task 3 description

### Completed Work
- List of completed items
- File paths modified
- Functions/components created

### Dependencies Needed
- What you need from other agents
- API contracts required
- Data formats expected

### Providing to Others
- What you're providing to other agents
- API endpoints available
- Data structures exported

### Blockers/Issues
- Current blockers
- Error messages
- Need help with

### Next Steps
- Immediate next tasks
- Timeline estimates
```

## Conflict Prevention Rules

### File Access
- ❌ **NEVER** write to another agent's file
- ❌ **NEVER** edit shared code files simultaneously
- ✅ **ALWAYS** coordinate through your agent file before touching shared files
- ✅ **READ** other agent files to stay synchronized

### Code File Coordination
Before modifying shared files:
1. Post in your agent file what you plan to modify
2. Check other agent files for conflicts
3. If conflict exists, negotiate in agent files first
4. Proceed only after confirmation

### API Contract Negotiation
1. Define contracts in agent files first
2. Get agreement from dependent agents
3. Implement only after consensus
4. Update all agents when changes occur

## Phase Synchronization

### Phase 1: Independent Development (12 min)
- All agents work on separate modules
- Minimal coordination needed
- Focus on individual components

### Phase 2A: API Contract Synchronization (8 min)
- **CRITICAL PHASE:** All agents must participate
- Review and agree on API contracts: [../architecture/api_contracts.md](../architecture/api_contracts.md)
- Negotiate any changes to data structures or endpoints
- Finalize integration interfaces before proceeding

### Phase 2B-2C: Integration (5 min each)  
- Agent-1 & Agent-2: Backend integration using agreed contracts
- Agent-3 & Agent-4: Frontend integration using agreed contracts
- Heavy coordination required

### Phase 3: Testing (5 min)
- Agent-3 & Agent-4: Testing coordination
- Share test results in agent files

### Phase 4: Deployment (5 min)
- Agent-1: Primary deployment responsibility
- Others provide deployment requirements

## Emergency Protocols

### Agent Completion Early
If you finish early:
1. Update your status in your agent file
2. Offer help to other agents
3. Start on next phase preparation
4. Do NOT start on other agents' work without permission

### Agent Blocked
If blocked:
1. Post blocker in your agent file immediately
2. Specify exactly what help is needed
3. Continue with non-blocked tasks
4. Check other agent files for assistance offers

### Merge Conflicts
If code conflicts occur:
1. Stop all development immediately
2. Post conflict details in all agent files
3. Negotiate resolution in agent files
4. Implement agreed solution
5. Confirm resolution in agent files

## Quality Assurance

### Before Committing Code
1. Update your agent file with changes
2. Verify no conflicts with other agents
3. Run local tests
4. Post test results in agent file

### Integration Checkpoints
- After each major component completion
- Before phase transitions
- When API contracts change
- When blockers are resolved

## Success Metrics
- All agents complete assigned tasks on time
- Zero merge conflicts
- Successful integration at each checkpoint
- Full system functionality at deployment

---
**Parent Documents:** [../status_master.md](../status_master.md) | [../README.md](../README.md)