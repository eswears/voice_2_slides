@echo off
echo ========================================
echo    Voice to Slides - Application Launcher
echo ========================================
echo.

REM Define ports
set FRONTEND_PORT=3000
set BACKEND_PORT=3103

echo [1/4] Checking and clearing ports...
echo.

REM Function to kill process on a port
echo Checking port %FRONTEND_PORT% (Frontend)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%FRONTEND_PORT%') do (
    echo Found process %%a on port %FRONTEND_PORT%, terminating...
    taskkill /PID %%a /F >nul 2>&1
)

echo Checking port %BACKEND_PORT% (Backend)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%BACKEND_PORT%') do (
    echo Found process %%a on port %BACKEND_PORT%, terminating...
    taskkill /PID %%a /F >nul 2>&1
)

echo Ports cleared!
echo.

echo [2/4] Starting Backend Server...
cd /d "%~dp0Voice_to_Slide_Generator\backend"
start "Backend Server - Port %BACKEND_PORT%" cmd /k "set PORT=%BACKEND_PORT% && npm start"

echo Waiting for backend to initialize...
timeout /t 5 /nobreak >nul

echo [3/4] Starting Frontend Application...
cd /d "%~dp0Voice_to_Slide_Generator\frontend\v2s-frontend"
start "Frontend App - Port %FRONTEND_PORT%" cmd /k "set PORT=%FRONTEND_PORT% && npm run dev"

echo.
echo [4/4] Application Started Successfully!
echo ========================================
echo.
echo Frontend:  http://localhost:%FRONTEND_PORT%
echo Backend:   http://localhost:%BACKEND_PORT%
echo.
echo API Endpoints:
echo   Health:     http://localhost:%BACKEND_PORT%/api/health
echo   Upload:     http://localhost:%BACKEND_PORT%/api/upload
echo   Transcribe: http://localhost:%BACKEND_PORT%/api/transcribe
echo   Generate:   http://localhost:%BACKEND_PORT%/api/generate-slides
echo.
echo Press any key to open the application in your browser...
pause >nul

start http://localhost:%FRONTEND_PORT%

echo.
echo Application is running. Close this window to keep services running.
echo To stop all services, close the Backend and Frontend console windows.
pause