# 🚀 Deployment Guide

## Overview

This guide covers deployment strategies for the Voice-to-Slide Generator, from development to production environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Deployment Options](#deployment-options)
4. [Production Deployment](#production-deployment)
5. [Monitoring & Maintenance](#monitoring--maintenance)
6. [Rollback Procedures](#rollback-procedures)

## Prerequisites

### System Requirements

```yaml
Minimum Requirements:
  CPU: 2 cores
  RAM: 4GB
  Storage: 20GB SSD
  Network: 100 Mbps

Recommended Requirements:
  CPU: 4+ cores
  RAM: 8GB+
  Storage: 50GB+ SSD
  Network: 1 Gbps
```

### Software Dependencies

```bash
# Required
node >= 18.0.0
npm >= 8.0.0
git >= 2.30.0

# Optional (for containerization)
docker >= 20.10.0
docker-compose >= 2.0.0

# Optional (for process management)
pm2 >= 5.0.0
```

## Environment Configuration

### Environment Variables

Create `.env` files for each environment:

```bash
# .env.production
NODE_ENV=production
PORT=3104
FRONTEND_PORT=3000

# API Keys (REQUIRED)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Database (PostgreSQL)
DATABASE_URL=postgresql://user:password@localhost:5432/v2s_production
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# Redis Cache
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your_redis_password

# Storage
UPLOAD_DIR=/var/v2s/uploads
TEMP_DIR=/var/v2s/temp
MAX_FILE_SIZE=52428800

# Security
JWT_SECRET=your_jwt_secret_key
CORS_ORIGIN=https://your-domain.com
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX=100

# Monitoring
SENTRY_DSN=https://...@sentry.io/...
LOG_LEVEL=info
```

### SSL Certificates

```bash
# Using Let's Encrypt
sudo apt-get update
sudo apt-get install certbot
sudo certbot certonly --standalone -d your-domain.com
```

## Deployment Options

### Option 1: Docker Deployment (Recommended)

```mermaid
graph TD
    subgraph "Docker Deployment"
        NGINX[Nginx Container]
        FRONT[Frontend Container]
        BACK[Backend Container]
        REDIS[Redis Container]
        PG[PostgreSQL Container]
    end
    
    NGINX --> FRONT
    NGINX --> BACK
    BACK --> REDIS
    BACK --> PG
```

#### Docker Compose Configuration

```yaml
# docker-compose.production.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend

  frontend:
    build:
      context: ./Voice_to_Slide_Generator/frontend/v2s-frontend
      dockerfile: Dockerfile
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=https://api.your-domain.com
    volumes:
      - frontend_build:/app/.next

  backend:
    build:
      context: ./Voice_to_Slide_Generator/backend
      dockerfile: Dockerfile
    environment:
      - NODE_ENV=production
    env_file:
      - .env.production
    volumes:
      - uploads:/app/uploads
      - temp:/app/temp
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: v2s_production
      POSTGRES_USER: v2s_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"

volumes:
  frontend_build:
  uploads:
  temp:
  postgres_data:
  redis_data:
```

#### Dockerfile - Frontend

```dockerfile
# Voice_to_Slide_Generator/frontend/v2s-frontend/Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system nodejs
RUN adduser --system nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

#### Dockerfile - Backend

```dockerfile
# Voice_to_Slide_Generator/backend/Dockerfile
FROM node:18-alpine

# Install FFmpeg for audio processing
RUN apk add --no-cache ffmpeg

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy application files
COPY . .

# Create necessary directories
RUN mkdir -p uploads temp downloads exports

# Set user
RUN addgroup -g 1001 nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

EXPOSE 3104

CMD ["node", "server.js"]
```

#### Deploy with Docker

```bash
# Build and start services
docker-compose -f docker-compose.production.yml up -d --build

# View logs
docker-compose -f docker-compose.production.yml logs -f

# Scale backend instances
docker-compose -f docker-compose.production.yml up -d --scale backend=3
```

### Option 2: PM2 Deployment

```bash
# Install PM2
npm install -g pm2

# Create ecosystem file
pm2 init
```

```javascript
// ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'v2s-backend',
      script: './Voice_to_Slide_Generator/backend/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3104
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_file: './logs/backend-combined.log',
      time: true
    },
    {
      name: 'v2s-frontend',
      script: './Voice_to_Slide_Generator/frontend/v2s-frontend/.next/standalone/server.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: './logs/frontend-error.log',
      out_file: './logs/frontend-out.log',
      log_file: './logs/frontend-combined.log',
      time: true
    }
  ]
};
```

```bash
# Start applications
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup startup script
pm2 startup

# Monitor
pm2 monit
```

### Option 3: Kubernetes Deployment

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: v2s-backend
  labels:
    app: v2s-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: v2s-backend
  template:
    metadata:
      labels:
        app: v2s-backend
    spec:
      containers:
      - name: backend
        image: your-registry/v2s-backend:latest
        ports:
        - containerPort: 3104
        env:
        - name: NODE_ENV
          value: "production"
        envFrom:
        - secretRef:
            name: v2s-secrets
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
---
apiVersion: v1
kind: Service
metadata:
  name: v2s-backend-service
spec:
  selector:
    app: v2s-backend
  ports:
    - protocol: TCP
      port: 3104
      targetPort: 3104
  type: LoadBalancer
```

### Option 4: Cloud Platform Deployment

#### AWS Deployment

```mermaid
graph TD
    subgraph "AWS Infrastructure"
        CF[CloudFront CDN]
        ALB[Application Load Balancer]
        ECS[ECS Fargate]
        RDS[RDS PostgreSQL]
        REDIS[ElastiCache Redis]
        S3[S3 Storage]
    end
    
    CF --> ALB
    ALB --> ECS
    ECS --> RDS
    ECS --> REDIS
    ECS --> S3
```

```bash
# Using AWS CLI
aws ecs create-cluster --cluster-name v2s-cluster

# Create task definition
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Create service
aws ecs create-service \
  --cluster v2s-cluster \
  --service-name v2s-service \
  --task-definition v2s-app:1 \
  --desired-count 2
```

#### Google Cloud Platform

```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/PROJECT-ID/v2s-app

# Deploy to Cloud Run
gcloud run deploy v2s-app \
  --image gcr.io/PROJECT-ID/v2s-app \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

#### Azure Deployment

```bash
# Create resource group
az group create --name v2s-rg --location eastus

# Create container instances
az container create \
  --resource-group v2s-rg \
  --name v2s-app \
  --image your-registry/v2s-app:latest \
  --dns-name-label v2s-app \
  --ports 3000 3104
```

## Production Deployment

### Pre-Deployment Checklist

```markdown
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] SSL certificates installed
- [ ] Database migrations run
- [ ] Backup system configured
- [ ] Monitoring setup complete
- [ ] Load testing completed
- [ ] Security scan passed
- [ ] Documentation updated
- [ ] Rollback plan ready
```

### Deployment Steps

```bash
#!/bin/bash
# deploy.sh

echo "Starting deployment..."

# 1. Backup current deployment
./scripts/backup.sh

# 2. Pull latest code
git pull origin main

# 3. Install dependencies
npm install --production

# 4. Build frontend
cd Voice_to_Slide_Generator/frontend/v2s-frontend
npm run build
cd ../../..

# 5. Run database migrations
npm run migrate:production

# 6. Restart services with zero downtime
pm2 reload ecosystem.config.js

# 7. Verify deployment
./scripts/health-check.sh

echo "Deployment complete!"
```

### Nginx Configuration

```nginx
# /etc/nginx/sites-available/v2s-generator
upstream backend {
    least_conn;
    server 127.0.0.1:3104;
    server 127.0.0.1:3105;
    server 127.0.0.1:3106;
}

upstream frontend {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001;
}

server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Frontend
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts for long-running requests
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # WebSocket support
    location /ws {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Static files
    location /static {
        alias /var/www/v2s-generator/static;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

## Monitoring & Maintenance

### Health Checks

```javascript
// health-check.js
const checks = [
  { name: 'Frontend', url: 'https://your-domain.com' },
  { name: 'Backend API', url: 'https://your-domain.com/api/health' },
  { name: 'Database', check: checkDatabase },
  { name: 'Redis', check: checkRedis },
  { name: 'Storage', check: checkStorage }
];

async function runHealthChecks() {
  for (const check of checks) {
    try {
      if (check.url) {
        const response = await fetch(check.url);
        console.log(`✅ ${check.name}: ${response.status}`);
      } else {
        await check.check();
        console.log(`✅ ${check.name}: Healthy`);
      }
    } catch (error) {
      console.error(`❌ ${check.name}: Failed`, error.message);
      process.exit(1);
    }
  }
}
```

### Monitoring Stack

```yaml
# docker-compose.monitoring.yml
version: '3.8'

services:
  prometheus:
    image: prom/prometheus
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    ports:
      - "9090:9090"

  grafana:
    image: grafana/grafana
    volumes:
      - grafana_data:/var/lib/grafana
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin

  node-exporter:
    image: prom/node-exporter
    ports:
      - "9100:9100"

volumes:
  prometheus_data:
  grafana_data:
```

### Backup Strategy

```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/v2s-generator"

# Backup database
pg_dump $DATABASE_URL > "$BACKUP_DIR/db_$DATE.sql"

# Backup uploads
tar -czf "$BACKUP_DIR/uploads_$DATE.tar.gz" /var/v2s/uploads

# Backup configuration
tar -czf "$BACKUP_DIR/config_$DATE.tar.gz" .env* nginx.conf

# Upload to S3
aws s3 sync $BACKUP_DIR s3://v2s-backups/

# Clean old backups (keep last 30 days)
find $BACKUP_DIR -mtime +30 -delete
```

## Rollback Procedures

### Automated Rollback

```bash
#!/bin/bash
# rollback.sh

echo "Initiating rollback..."

# Get previous version
PREVIOUS_VERSION=$(git tag | tail -2 | head -1)

# Checkout previous version
git checkout $PREVIOUS_VERSION

# Restore database
pg_restore -d $DATABASE_URL /backups/latest.sql

# Rebuild and restart
npm install
npm run build
pm2 restart all

echo "Rollback to $PREVIOUS_VERSION complete"
```

### Manual Rollback Steps

1. **Stop current services**
   ```bash
   pm2 stop all
   ```

2. **Restore previous code**
   ```bash
   git checkout tags/v1.0.0
   ```

3. **Restore database**
   ```bash
   psql $DATABASE_URL < backup.sql
   ```

4. **Clear caches**
   ```bash
   redis-cli FLUSHALL
   ```

5. **Restart services**
   ```bash
   pm2 restart all
   ```

## Performance Optimization

### CDN Configuration

```javascript
// CDN URLs for static assets
const CDN_URLS = {
  js: 'https://cdn.your-domain.com/js',
  css: 'https://cdn.your-domain.com/css',
  images: 'https://cdn.your-domain.com/images'
};
```

### Caching Strategy

```nginx
# Static asset caching
location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}

# API response caching
location ~ ^/api/(presentations|exports) {
    proxy_cache api_cache;
    proxy_cache_valid 200 1h;
    proxy_cache_key "$scheme$request_method$host$request_uri";
}
```

## Security Hardening

### Firewall Rules

```bash
# Allow only necessary ports
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp  # SSH
ufw allow 80/tcp  # HTTP
ufw allow 443/tcp # HTTPS
ufw enable
```

### Fail2ban Configuration

```ini
# /etc/fail2ban/jail.local
[v2s-api]
enabled = true
port = 80,443
filter = v2s-api
logpath = /var/log/nginx/access.log
maxretry = 10
bantime = 3600
```

## Troubleshooting Deployment

### Common Issues

| Issue | Solution |
|-------|----------|
| Port already in use | `lsof -i :PORT` and kill process |
| Memory issues | Increase swap or upgrade instance |
| SSL certificate errors | Renew with `certbot renew` |
| Database connection | Check connection string and firewall |
| Redis connection | Verify password and port |

### Debug Mode

```bash
# Enable debug logging
export DEBUG=*
export LOG_LEVEL=debug
npm start
```

---

## Conclusion

This deployment guide covers multiple strategies for deploying the Voice-to-Slide Generator. Choose the approach that best fits your infrastructure and scaling needs. Always test deployments in a staging environment before production.