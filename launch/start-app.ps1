# Voice to Slides - Application Launcher Script
# PowerShell Version

$host.UI.RawUI.WindowTitle = "Voice to Slides Launcher"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Voice to Slides - Application Launcher" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Configuration
$FRONTEND_PORT = 3000
$BACKEND_PORT = 3103
$PROJECT_ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
$BACKEND_PATH = Join-Path $PROJECT_ROOT "Voice_to_Slide_Generator\backend"
$FRONTEND_PATH = Join-Path $PROJECT_ROOT "Voice_to_Slide_Generator\frontend\v2s-frontend"

# Function to check if port is in use
function Test-Port {
    param($Port)
    $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    return $connection -ne $null
}

# Function to kill process on port
function Stop-ProcessOnPort {
    param($Port, $ServiceName)
    
    Write-Host "Checking port ${Port} (${ServiceName})..." -ForegroundColor Gray
    
    $connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    if ($connections) {
        $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($pid in $pids) {
            try {
                $process = Get-Process -Id $pid -ErrorAction SilentlyContinue
                if ($process) {
                    Write-Host "  Found $($process.ProcessName) (PID: $pid) on port $Port, terminating..." -ForegroundColor Yellow
                    Stop-Process -Id $pid -Force
                    Start-Sleep -Seconds 1
                }
            } catch {
                Write-Host "  Could not stop process $pid" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "  Port $Port is free" -ForegroundColor Green
    }
}

# Step 1: Clear ports
Write-Host "[1/5] Clearing ports..." -ForegroundColor Cyan
Write-Host ""
Stop-ProcessOnPort -Port $FRONTEND_PORT -ServiceName "Frontend"
Stop-ProcessOnPort -Port $BACKEND_PORT -ServiceName "Backend"
Write-Host ""

# Step 2: Check Node.js
Write-Host "[2/5] Checking Node.js installation..." -ForegroundColor Cyan
try {
    $nodeVersion = node --version
    Write-Host "  Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  Node.js not found! Please install Node.js first." -ForegroundColor Red
    Write-Host "  Download from: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host ""

# Step 3: Install dependencies if needed
Write-Host "[3/5] Checking dependencies..." -ForegroundColor Cyan

# Check backend dependencies
if (-not (Test-Path (Join-Path $BACKEND_PATH "node_modules"))) {
    Write-Host "  Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location $BACKEND_PATH
    npm install
} else {
    Write-Host "  Backend dependencies OK" -ForegroundColor Green
}

# Check frontend dependencies  
if (-not (Test-Path (Join-Path $FRONTEND_PATH "node_modules"))) {
    Write-Host "  Installing frontend dependencies..." -ForegroundColor Yellow
    Set-Location $FRONTEND_PATH
    npm install
} else {
    Write-Host "  Frontend dependencies OK" -ForegroundColor Green
}
Write-Host ""

# Step 4: Start Backend
Write-Host "[4/5] Starting Backend Server..." -ForegroundColor Cyan
$backendScript = @"
cd '$BACKEND_PATH'
`$env:PORT = $BACKEND_PORT
Write-Host 'Backend Server Starting on port $BACKEND_PORT...' -ForegroundColor Green
npm start
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendScript -WindowStyle Normal

Write-Host "  Waiting for backend to initialize..." -ForegroundColor Gray
Start-Sleep -Seconds 5

# Verify backend is running
try {
    $response = Invoke-WebRequest -Uri "http://localhost:$BACKEND_PORT/api/health" -Method Get -TimeoutSec 5
    Write-Host "  Backend is running!" -ForegroundColor Green
} catch {
    Write-Host "  Warning: Backend may not be fully initialized yet" -ForegroundColor Yellow
}
Write-Host ""

# Step 5: Start Frontend
Write-Host "[5/5] Starting Frontend Application..." -ForegroundColor Cyan
$frontendScript = @"
cd '$FRONTEND_PATH'
`$env:PORT = $FRONTEND_PORT
Write-Host 'Frontend Application Starting on port $FRONTEND_PORT...' -ForegroundColor Green
npm run dev
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendScript -WindowStyle Normal

Write-Host "  Waiting for frontend to compile..." -ForegroundColor Gray
Start-Sleep -Seconds 8
Write-Host ""

# Display success message
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Application Started Successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Frontend:  " -NoNewline -ForegroundColor White
Write-Host "http://localhost:$FRONTEND_PORT" -ForegroundColor Cyan
Write-Host "Backend:   " -NoNewline -ForegroundColor White
Write-Host "http://localhost:$BACKEND_PORT" -ForegroundColor Cyan
Write-Host ""
Write-Host "API Endpoints:" -ForegroundColor Yellow
Write-Host "  Health:     http://localhost:$BACKEND_PORT/api/health" -ForegroundColor Gray
Write-Host "  Upload:     http://localhost:$BACKEND_PORT/api/upload" -ForegroundColor Gray
Write-Host "  Transcribe: http://localhost:$BACKEND_PORT/api/transcribe" -ForegroundColor Gray
Write-Host "  Generate:   http://localhost:$BACKEND_PORT/api/generate-slides" -ForegroundColor Gray
Write-Host ""

# Ask to open browser
$openBrowser = Read-Host "Open application in browser? (Y/N)"
if ($openBrowser -eq 'Y' -or $openBrowser -eq 'y') {
    Start-Process "http://localhost:$FRONTEND_PORT"
}

Write-Host ""
Write-Host "Services are running in separate windows." -ForegroundColor Green
Write-Host "To stop all services, close the Backend and Frontend console windows." -ForegroundColor Yellow
Write-Host ""
Read-Host "Press Enter to exit this launcher"