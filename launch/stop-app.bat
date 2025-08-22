@echo off
echo ========================================
echo    Stopping Voice to Slides Application
echo ========================================
echo.

REM Define ports
set FRONTEND_PORT=3000
set BACKEND_PORT=3103

echo Stopping Frontend (Port %FRONTEND_PORT%)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%FRONTEND_PORT%') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   Stopped process %%a
)

echo Stopping Backend (Port %BACKEND_PORT%)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%BACKEND_PORT%') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   Stopped process %%a
)

echo.
echo Killing any remaining Node.js processes...
taskkill /IM node.exe /F >nul 2>&1

echo.
echo All services stopped successfully!
echo.
pause