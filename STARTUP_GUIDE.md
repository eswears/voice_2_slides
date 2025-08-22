# 🚀 Voice to Slides - Quick Start Guide

## 📋 Prerequisites
- Node.js 18+ installed
- npm 8+ installed

## 🎯 Quick Start

### Option 1: One-Click Start (Recommended)
```bash
# From the project root directory
npm start
```

### Option 2: Platform-Specific Scripts

#### Windows Command Prompt:
```bash
start-app.bat
```

#### Windows PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File start-app.ps1
```

#### Cross-Platform (Node.js):
```bash
node start-app.js
```

## 🛑 Stopping the Application

### Windows:
```bash
stop-app.bat
```

### Or manually close the two terminal windows (Backend and Frontend)

## 🔧 Manual Start (for development)

### Terminal 1 - Backend:
```bash
cd Voice_to_Slide_Generator\backend
set PORT=3103
npm start
```

### Terminal 2 - Frontend:
```bash
cd Voice_to_Slide_Generator\frontend\v2s-frontend
set PORT=3000
npm run dev
```

## 📍 Default Ports
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3103

## 🔄 Port Management
The startup scripts automatically:
1. Check if ports 3000 and 3103 are in use
2. Kill any processes using those ports
3. Start the services on the cleared ports

## 📝 Available npm Scripts
From the root directory:
- `npm start` - Start both frontend and backend
- `npm run stop` - Stop all services
- `npm run install:all` - Install dependencies for both projects
- `npm run test:backend` - Run backend tests
- `npm run test:frontend` - Run frontend tests

## 🆘 Troubleshooting

### Port already in use:
The startup scripts handle this automatically, but if needed:
```bash
# Windows - Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Windows - Kill process on port 3103
netstat -ano | findstr :3103
taskkill /PID <PID> /F
```

### Dependencies not installed:
```bash
npm run install:all
```

### Node.js not found:
Download and install from https://nodejs.org/

## 🎉 Success!
Once started, the application will:
1. Clear required ports
2. Start backend server
3. Start frontend application
4. Open your browser automatically (optional)

Enjoy using Voice to Slides! 🎤➡️📊