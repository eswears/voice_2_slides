#!/usr/bin/env node

const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const readline = require('readline');
const { platform } = require('os');

// Configuration
const FRONTEND_PORT = 3000;
const BACKEND_PORT = 3104;
const PROJECT_ROOT = __dirname;
const BACKEND_PATH = path.join(PROJECT_ROOT, 'Voice_to_Slide_Generator', 'backend');
const FRONTEND_PATH = path.join(PROJECT_ROOT, 'Voice_to_Slide_Generator', 'frontend', 'v2s-frontend');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  gray: '\x1b[90m'
};

const log = {
  info: (msg) => console.log(`${colors.cyan}${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}${msg}${colors.reset}`),
  gray: (msg) => console.log(`${colors.gray}${msg}${colors.reset}`)
};

// Create readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Function to check if port is in use
function checkPort(port) {
  return new Promise((resolve) => {
    const command = platform() === 'win32' 
      ? `netstat -ano | findstr :${port}`
      : `lsof -i :${port}`;
    
    exec(command, (error, stdout) => {
      resolve(stdout.trim().length > 0);
    });
  });
}

// Function to kill process on port
function killPort(port, serviceName) {
  return new Promise((resolve) => {
    log.gray(`Checking port ${port} (${serviceName})...`);
    
    if (platform() === 'win32') {
      // Windows
      exec(`for /f "tokens=5" %a in ('netstat -ano ^| findstr :${port}') do taskkill /PID %a /F`, (error) => {
        if (!error) {
          log.warning(`  Cleared port ${port}`);
        } else {
          log.success(`  Port ${port} is free`);
        }
        resolve();
      });
    } else {
      // Mac/Linux
      exec(`lsof -ti :${port} | xargs kill -9`, (error) => {
        if (!error) {
          log.warning(`  Cleared port ${port}`);
        } else {
          log.success(`  Port ${port} is free`);
        }
        resolve();
      });
    }
  });
}

// Function to check if dependencies are installed
function checkDependencies(projectPath, projectName) {
  const nodeModulesPath = path.join(projectPath, 'node_modules');
  if (!fs.existsSync(nodeModulesPath)) {
    log.warning(`  Installing ${projectName} dependencies...`);
    return new Promise((resolve) => {
      const install = spawn('npm', ['install'], {
        cwd: projectPath,
        shell: true,
        stdio: 'inherit'
      });
      install.on('close', resolve);
    });
  } else {
    log.success(`  ${projectName} dependencies OK`);
    return Promise.resolve();
  }
}

// Function to start a service
function startService(name, projectPath, port, command) {
  return new Promise((resolve) => {
    log.info(`Starting ${name}...`);
    
    const env = { ...process.env, PORT: port };
    const service = spawn('npm', [command], {
      cwd: projectPath,
      env,
      shell: true,
      detached: true,
      stdio: 'ignore'
    });
    
    service.unref();
    log.success(`  ${name} started on port ${port}`);
    resolve();
  });
}

// Function to wait with message
function wait(ms, message) {
  return new Promise((resolve) => {
    if (message) log.gray(message);
    setTimeout(resolve, ms);
  });
}

// Main startup sequence
async function startApp() {
  console.clear();
  log.info('========================================');
  log.warning('   Voice to Slides - Application Launcher');
  log.info('========================================');
  console.log('');

  try {
    // Step 1: Clear ports
    log.info('[1/5] Clearing ports...');
    await killPort(FRONTEND_PORT, 'Frontend');
    await killPort(BACKEND_PORT, 'Backend');
    console.log('');

    // Step 2: Check Node.js
    log.info('[2/5] Checking Node.js installation...');
    exec('node --version', (error, stdout) => {
      if (error) {
        log.error('  Node.js not found! Please install Node.js first.');
        log.warning('  Download from: https://nodejs.org/');
        process.exit(1);
      }
      log.success(`  Node.js version: ${stdout.trim()}`);
    });
    console.log('');

    // Step 3: Check dependencies
    log.info('[3/5] Checking dependencies...');
    await checkDependencies(BACKEND_PATH, 'Backend');
    await checkDependencies(FRONTEND_PATH, 'Frontend');
    console.log('');

    // Step 4: Start Backend
    log.info('[4/5] Starting Backend Server...');
    
    // Start backend in new terminal window
    if (platform() === 'win32') {
      exec(`start "Backend Server - Port ${BACKEND_PORT}" cmd /k "cd /d ${BACKEND_PATH} && set PORT=${BACKEND_PORT} && npm start"`);
    } else {
      // Mac/Linux
      const terminal = platform() === 'darwin' 
        ? `osascript -e 'tell app "Terminal" to do script "cd ${BACKEND_PATH} && PORT=${BACKEND_PORT} npm start"'`
        : `gnome-terminal -- bash -c "cd ${BACKEND_PATH} && PORT=${BACKEND_PORT} npm start; exec bash"`;
      exec(terminal);
    }
    
    await wait(5000, '  Waiting for backend to initialize...');
    console.log('');

    // Step 5: Start Frontend
    log.info('[5/5] Starting Frontend Application...');
    
    // Start frontend in new terminal window
    if (platform() === 'win32') {
      exec(`start "Frontend App - Port ${FRONTEND_PORT}" cmd /k "cd /d ${FRONTEND_PATH} && set PORT=${FRONTEND_PORT} && npm run dev"`);
    } else {
      // Mac/Linux
      const terminal = platform() === 'darwin'
        ? `osascript -e 'tell app "Terminal" to do script "cd ${FRONTEND_PATH} && PORT=${FRONTEND_PORT} npm run dev"'`
        : `gnome-terminal -- bash -c "cd ${FRONTEND_PATH} && PORT=${FRONTEND_PORT} npm run dev; exec bash"`;
      exec(terminal);
    }
    
    await wait(8000, '  Waiting for frontend to compile...');
    console.log('');

    // Display success message
    log.info('========================================');
    log.success('   Application Started Successfully!');
    log.info('========================================');
    console.log('');
    console.log(`Frontend:  ${colors.cyan}http://localhost:${FRONTEND_PORT}${colors.reset}`);
    console.log(`Backend:   ${colors.cyan}http://localhost:${BACKEND_PORT}${colors.reset}`);
    console.log('');
    log.warning('API Endpoints:');
    log.gray(`  Health:     http://localhost:${BACKEND_PORT}/api/health`);
    log.gray(`  Upload:     http://localhost:${BACKEND_PORT}/api/upload`);
    log.gray(`  Transcribe: http://localhost:${BACKEND_PORT}/api/transcribe`);
    log.gray(`  Generate:   http://localhost:${BACKEND_PORT}/api/generate-slides`);
    console.log('');

    // Ask to open browser
    rl.question('Open application in browser? (Y/N): ', (answer) => {
      if (answer.toLowerCase() === 'y') {
        const url = `http://localhost:${FRONTEND_PORT}`;
        const openCommand = platform() === 'win32' 
          ? `start ${url}`
          : platform() === 'darwin'
          ? `open ${url}`
          : `xdg-open ${url}`;
        
        exec(openCommand);
      }
      
      console.log('');
      log.success('Services are running in separate windows.');
      log.warning('To stop all services, close the Backend and Frontend console windows.');
      console.log('');
      
      rl.question('Press Enter to exit this launcher...', () => {
        rl.close();
        process.exit(0);
      });
    });

  } catch (error) {
    log.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

// Run the app
startApp();