@echo off
echo ========================================
echo    Voice to Slides - Starting Application
echo ========================================
echo.

REM Kill any existing processes on our ports
echo Clearing ports...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3103') do (
    taskkill /PID %%a /F >nul 2>&1
)

REM Start Backend
echo Starting Backend Server on port 3103...
cd /d "%~dp0Voice_to_Slide_Generator\backend"
start /min cmd /c "set PORT=3103 && npm start"

REM Wait a bit for backend to start
timeout /t 3 /nobreak >nul

REM Start Frontend
echo Starting Frontend on port 3000...
cd /d "%~dp0Voice_to_Slide_Generator\frontend\v2s-frontend"
start /min cmd /c "set PORT=3000 && npm run dev"

echo.
echo ========================================
echo Application starting...
echo.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:3103
echo.
echo Services are starting in background windows.
echo ========================================
echo.
timeout /t 5