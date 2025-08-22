# ⚙️ Configuration Guide

## Overview

This guide covers all configuration options for the Voice-to-Slide Generator, including environment variables, application settings, and customization options.

## Environment Variables

### Required Variables

These variables MUST be set for the application to function:

```bash
# API Keys
OPENAI_API_KEY=sk-...              # OpenAI API key for Whisper
ANTHROPIC_API_KEY=sk-ant-...       # Anthropic Claude API key

# Application Ports
PORT=3104                           # Backend server port
FRONTEND_PORT=3000                  # Frontend server port
```

### Optional Variables

```bash
# Environment
NODE_ENV=production                 # production | development | test

# Database (if using PostgreSQL)
DATABASE_URL=postgresql://user:pass@localhost:5432/v2s
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10
DATABASE_SSL=true

# Redis Cache
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your_password
REDIS_TTL=3600                     # Cache TTL in seconds

# File Storage
UPLOAD_DIR=./uploads                # Upload directory
TEMP_DIR=./temp                     # Temporary files directory
MAX_FILE_SIZE=52428800              # Max file size in bytes (50MB)
CLEANUP_INTERVAL=3600000            # Cleanup interval in ms (1 hour)
FILE_RETENTION_HOURS=24             # Hours to keep uploaded files

# Security
JWT_SECRET=your-secret-key-min-32-chars
SESSION_SECRET=your-session-secret
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_WINDOW=60000             # Rate limit window in ms
RATE_LIMIT_MAX=100                  # Max requests per window

# API Configuration
OPENAI_MODEL=whisper-1              # Whisper model
OPENAI_TIMEOUT=30000                # API timeout in ms
CLAUDE_MODEL=claude-3-opus-20240229 # Claude model
CLAUDE_MAX_TOKENS=4000              # Max tokens for Claude
API_RETRY_ATTEMPTS=3                # Number of retry attempts
API_RETRY_DELAY=1000                # Delay between retries in ms

# Monitoring
SENTRY_DSN=https://...@sentry.io/...
LOG_LEVEL=info                      # debug | info | warn | error
LOG_FILE=./logs/app.log
ENABLE_METRICS=true

# Feature Flags
ENABLE_AUDIO_COMPRESSION=true
ENABLE_CACHING=true
ENABLE_WEBHOOKS=false
ENABLE_ANALYTICS=true
```

## Application Configuration

### Backend Configuration

Create `config/app.config.js`:

```javascript
module.exports = {
  app: {
    name: 'Voice-to-Slide Generator',
    version: '1.0.0',
    description: 'AI-powered presentation generator',
    
    // Server settings
    server: {
      port: process.env.PORT || 3104,
      host: process.env.HOST || '0.0.0.0',
      timeout: 120000, // 2 minutes
      
      // CORS settings
      cors: {
        origin: process.env.CORS_ORIGIN || '*',
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization']
      }
    },
    
    // File upload settings
    upload: {
      maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 52428800,
      allowedMimeTypes: [
        'audio/mpeg',
        'audio/mp3',
        'audio/mp4',
        'audio/m4a',
        'audio/webm',
        'audio/wav',
        'audio/ogg'
      ],
      allowedExtensions: ['.mp3', '.m4a', '.webm', '.wav', '.ogg'],
      uploadDir: process.env.UPLOAD_DIR || './uploads',
      tempDir: process.env.TEMP_DIR || './temp'
    },
    
    // Audio processing
    audio: {
      enableCompression: process.env.ENABLE_AUDIO_COMPRESSION === 'true',
      compressionOptions: {
        bitrate: '128k',
        sampleRate: 22050,
        channels: 1
      },
      maxDuration: 600, // 10 minutes in seconds
      minDuration: 10   // 10 seconds minimum
    },
    
    // AI Services
    ai: {
      openai: {
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'whisper-1',
        temperature: 0,
        timeout: parseInt(process.env.OPENAI_TIMEOUT) || 30000,
        maxRetries: 3
      },
      
      claude: {
        apiKey: process.env.ANTHROPIC_API_KEY,
        model: process.env.CLAUDE_MODEL || 'claude-3-opus-20240229',
        maxTokens: parseInt(process.env.CLAUDE_MAX_TOKENS) || 4000,
        temperature: 0.7,
        timeout: 60000,
        systemPrompt: `You are an expert presentation designer...`
      }
    },
    
    // Caching
    cache: {
      enabled: process.env.ENABLE_CACHING === 'true',
      ttl: parseInt(process.env.REDIS_TTL) || 3600,
      redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        password: process.env.REDIS_PASSWORD
      }
    },
    
    // Rate limiting
    rateLimit: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 60000,
      max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
      message: 'Too many requests, please try again later.'
    },
    
    // Logging
    logging: {
      level: process.env.LOG_LEVEL || 'info',
      file: process.env.LOG_FILE || './logs/app.log',
      console: true,
      timestamp: true
    }
  }
};
```

### Frontend Configuration

Create `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Environment variables
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3104',
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3104',
    NEXT_PUBLIC_MAX_FILE_SIZE: process.env.MAX_FILE_SIZE || '52428800',
    NEXT_PUBLIC_SUPPORTED_FORMATS: 'mp3,m4a,webm,wav,ogg',
    NEXT_PUBLIC_GA_ID: process.env.GA_ID,
    NEXT_PUBLIC_SENTRY_DSN: process.env.SENTRY_DSN
  },
  
  // Image optimization
  images: {
    domains: ['localhost', 'your-cdn.com'],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384]
  },
  
  // Webpack configuration
  webpack: (config, { isServer }) => {
    // Audio file handling
    config.module.rules.push({
      test: /\.(mp3|wav|ogg)$/,
      use: {
        loader: 'file-loader',
        options: {
          publicPath: '/_next/static/audio/',
          outputPath: 'static/audio/',
          name: '[name].[hash].[ext]'
        }
      }
    });
    
    return config;
  },
  
  // Headers
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' }
        ]
      }
    ];
  },
  
  // Redirects
  async redirects() {
    return [
      {
        source: '/home',
        destination: '/',
        permanent: true
      }
    ];
  },
  
  // Rewrites
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL}/api/:path*`
      }
    ];
  }
};

module.exports = nextConfig;
```

## Theme Configuration

### Color Schemes

Create `config/themes.js`:

```javascript
export const themes = {
  ocean: {
    name: 'Deep Ocean',
    primary: '#0c1445',
    secondary: '#2d4a66',
    accent: '#7877c6',
    gradient: 'linear-gradient(135deg, #0c1445 0%, #2d4a66 100%)'
  },
  
  cosmic: {
    name: 'Purple Cosmic',
    primary: '#1a0b2e',
    secondary: '#533483',
    accent: '#a855f7',
    gradient: 'linear-gradient(135deg, #1a0b2e 0%, #533483 100%)'
  },
  
  forest: {
    name: 'Emerald Forest',
    primary: '#064e3b',
    secondary: '#059669',
    accent: '#34d399',
    gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 100%)'
  },
  
  sunset: {
    name: 'Sunset Horizon',
    primary: '#7c2d12',
    secondary: '#f59e0b',
    accent: '#fbbf24',
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #f59e0b 100%)'
  },
  
  aurora: {
    name: 'Arctic Aurora',
    primary: '#0f172a',
    secondary: '#475569',
    accent: '#3b82f6',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #475569 100%)'
  },
  
  matrix: {
    name: 'Digital Matrix',
    primary: '#1a1a2e',
    secondary: '#0f3460',
    accent: '#00ff7f',
    gradient: 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)'
  }
};
```

## Feature Flags

### Managing Features

Create `config/features.js`:

```javascript
export const features = {
  // Core features
  audioRecording: {
    enabled: true,
    maxDuration: 300, // 5 minutes
    formats: ['webm', 'mp3']
  },
  
  fileUpload: {
    enabled: true,
    maxSize: 52428800, // 50MB
    formats: ['mp3', 'm4a', 'wav', 'webm', 'ogg']
  },
  
  // Export features
  exports: {
    pdf: {
      enabled: true,
      darkMode: true,
      includeNotes: true
    },
    html: {
      enabled: true,
      interactive: true
    },
    pptx: {
      enabled: false, // Coming soon
      template: 'modern'
    }
  },
  
  // AI features
  ai: {
    transcription: {
      enabled: true,
      provider: 'openai',
      model: 'whisper-1'
    },
    generation: {
      enabled: true,
      provider: 'anthropic',
      model: 'claude-3'
    },
    enhancement: {
      enabled: false, // Experimental
      autoCorrect: true,
      smartFormatting: true
    }
  },
  
  // UI features
  ui: {
    darkMode: true,
    animations: true,
    soundEffects: false,
    tutorials: true,
    advancedEditor: false
  },
  
  // Analytics
  analytics: {
    enabled: process.env.NODE_ENV === 'production',
    googleAnalytics: process.env.NEXT_PUBLIC_GA_ID,
    errorTracking: true,
    performanceMonitoring: true
  }
};

// Feature flag checker
export function isFeatureEnabled(feature) {
  const parts = feature.split('.');
  let current = features;
  
  for (const part of parts) {
    if (!current[part]) return false;
    current = current[part];
  }
  
  return current.enabled !== false;
}
```

## Performance Configuration

### Optimization Settings

```javascript
// config/performance.js
export const performance = {
  // Caching
  cache: {
    staticAssets: 31536000, // 1 year
    apiResponses: 3600,      // 1 hour
    presentations: 86400     // 24 hours
  },
  
  // Compression
  compression: {
    enabled: true,
    level: 6,
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) {
        return false;
      }
      return compression.filter(req, res);
    }
  },
  
  // Throttling
  throttle: {
    transcription: {
      concurrent: 5,
      perMinute: 20
    },
    generation: {
      concurrent: 3,
      perMinute: 10
    }
  },
  
  // Resource limits
  limits: {
    maxConcurrentUploads: 10,
    maxQueueSize: 100,
    maxMemoryUsage: '1GB',
    maxCpuUsage: '80%'
  }
};
```

## Database Configuration

### PostgreSQL Setup

```sql
-- Create database
CREATE DATABASE v2s_production;

-- Create tables
CREATE TABLE presentations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(500),
  slides JSONB,
  transcription TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id VARCHAR(255) UNIQUE NOT NULL,
  filename VARCHAR(500),
  mimetype VARCHAR(100),
  size BIGINT,
  path VARCHAR(1000),
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX idx_presentations_file_id ON presentations(file_id);
CREATE INDEX idx_presentations_created_at ON presentations(created_at);
CREATE INDEX idx_uploads_file_id ON uploads(file_id);
CREATE INDEX idx_uploads_status ON uploads(status);
```

### Redis Configuration

```bash
# redis.conf
maxmemory 256mb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
appendonly yes
appendfilename "v2s.aof"
```

## Nginx Configuration

```nginx
# /etc/nginx/sites-available/v2s-generator
server {
    listen 80;
    server_name yourdomain.com;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Proxy settings
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    location /api {
        proxy_pass http://localhost:3104;
        proxy_http_version 1.1;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # File upload settings
        client_max_body_size 50M;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_read_timeout 300s;
    }
    
    # Static files
    location /static {
        alias /var/www/v2s-generator/static;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

## Docker Configuration

### Docker Compose Override

```yaml
# docker-compose.override.yml
version: '3.8'

services:
  backend:
    environment:
      - DEBUG=v2s:*
      - LOG_LEVEL=debug
    volumes:
      - ./Voice_to_Slide_Generator/backend:/app
      - /app/node_modules
    command: npm run dev
    
  frontend:
    environment:
      - NODE_ENV=development
    volumes:
      - ./Voice_to_Slide_Generator/frontend/v2s-frontend:/app
      - /app/node_modules
      - /app/.next
    command: npm run dev
```

## Monitoring Configuration

### Prometheus Metrics

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'v2s-backend'
    static_configs:
      - targets: ['localhost:3104']
    metrics_path: /metrics
    
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['localhost:9100']
```

### Grafana Dashboard

```json
{
  "dashboard": {
    "title": "V2S Generator Metrics",
    "panels": [
      {
        "title": "Request Rate",
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])"
          }
        ]
      },
      {
        "title": "Error Rate",
        "targets": [
          {
            "expr": "rate(http_errors_total[5m])"
          }
        ]
      },
      {
        "title": "Processing Time",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, processing_duration_seconds)"
          }
        ]
      }
    ]
  }
}
```

## Validation

### Configuration Validator

```javascript
// scripts/validate-config.js
const requiredEnvVars = [
  'OPENAI_API_KEY',
  'ANTHROPIC_API_KEY',
  'PORT',
  'FRONTEND_PORT'
];

const optionalEnvVars = [
  'DATABASE_URL',
  'REDIS_URL',
  'JWT_SECRET',
  'SENTRY_DSN'
];

function validateConfig() {
  const missing = [];
  const warnings = [];
  
  // Check required variables
  for (const varName of requiredEnvVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }
  
  // Check optional variables
  for (const varName of optionalEnvVars) {
    if (!process.env[varName]) {
      warnings.push(varName);
    }
  }
  
  // Report results
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(v => console.error(`  - ${v}`));
    process.exit(1);
  }
  
  if (warnings.length > 0) {
    console.warn('⚠️  Missing optional environment variables:');
    warnings.forEach(v => console.warn(`  - ${v}`));
  }
  
  console.log('✅ Configuration validated successfully');
}

validateConfig();
```

---

## Conclusion

Proper configuration is crucial for the Voice-to-Slide Generator to function optimally. Always validate your configuration before deployment and use environment-specific settings for development, staging, and production environments.