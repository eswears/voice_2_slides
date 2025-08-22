# 🏗️ System Architecture

## Overview

The Voice-to-Slide Generator is built on a modern microservices-inspired architecture with clear separation of concerns between frontend presentation, backend processing, and AI services integration.

## System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        UI[Next.js Frontend]
        PWA[Progressive Web App]
    end
    
    subgraph "API Gateway"
        NGINX[Nginx Reverse Proxy]
        RL[Rate Limiter]
    end
    
    subgraph "Application Layer"
        BE[Express.js Backend]
        WS[WebSocket Server]
        QUEUE[Job Queue]
    end
    
    subgraph "Processing Layer"
        AUDIO[Audio Processor]
        TRANS[Transcription Service]
        GEN[Slide Generator]
        CACHE[Redis Cache]
    end
    
    subgraph "AI Services"
        WHISPER[OpenAI Whisper API]
        CLAUDE[Anthropic Claude API]
    end
    
    subgraph "Storage Layer"
        FS[File System]
        S3[S3-Compatible Storage]
        DB[(PostgreSQL)]
    end
    
    UI --> NGINX
    PWA --> NGINX
    NGINX --> RL
    RL --> BE
    BE --> WS
    BE --> QUEUE
    QUEUE --> AUDIO
    AUDIO --> TRANS
    TRANS --> WHISPER
    TRANS --> GEN
    GEN --> CLAUDE
    BE --> CACHE
    AUDIO --> FS
    BE --> S3
    BE --> DB
```

## Component Architecture

### Frontend Architecture

```mermaid
graph LR
    subgraph "Next.js Application"
        APP[App Router]
        PAGES[Pages]
        COMP[Components]
        HOOKS[Custom Hooks]
        UTILS[Utilities]
    end
    
    subgraph "State Management"
        CONTEXT[React Context]
        LOCAL[Local State]
        CACHE2[SWR Cache]
    end
    
    subgraph "API Layer"
        CLIENT[API Client]
        WS2[WebSocket Client]
    end
    
    APP --> PAGES
    PAGES --> COMP
    COMP --> HOOKS
    HOOKS --> UTILS
    COMP --> CONTEXT
    COMP --> LOCAL
    HOOKS --> CACHE2
    HOOKS --> CLIENT
    HOOKS --> WS2
```

### Backend Architecture

```mermaid
graph TD
    subgraph "Express Application"
        ROUTES[Route Handlers]
        MW[Middleware Stack]
        CTRL[Controllers]
        SVC[Services]
        MODELS[Data Models]
    end
    
    subgraph "Middleware"
        AUTH[Authentication]
        VALID[Validation]
        ERROR[Error Handler]
        LOG[Logger]
    end
    
    subgraph "Services"
        UPLOAD[Upload Service]
        PROC[Processing Service]
        AI[AI Service]
        EXPORT[Export Service]
    end
    
    ROUTES --> MW
    MW --> AUTH
    MW --> VALID
    MW --> ERROR
    MW --> LOG
    MW --> CTRL
    CTRL --> SVC
    SVC --> MODELS
    SVC --> UPLOAD
    SVC --> PROC
    SVC --> AI
    SVC --> EXPORT
```

## Data Flow

### Audio Processing Pipeline

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant AudioProc
    participant Whisper
    participant Claude
    participant Storage
    
    User->>Frontend: Upload/Record Audio
    Frontend->>Backend: POST /api/upload
    Backend->>Storage: Save temp file
    Backend->>AudioProc: Process audio
    AudioProc->>AudioProc: Compress & optimize
    AudioProc->>Whisper: Transcribe
    Whisper-->>Backend: Transcription
    Backend->>Claude: Generate slides
    Claude-->>Backend: Slide content
    Backend->>Storage: Save presentation
    Backend-->>Frontend: Presentation data
    Frontend-->>User: Display slides
```

### Real-time Progress Updates

```mermaid
sequenceDiagram
    participant Client
    participant WebSocket
    participant Backend
    participant Queue
    participant Worker
    
    Client->>WebSocket: Connect
    WebSocket->>Backend: Register client
    Backend->>Queue: Add job
    Queue->>Worker: Process job
    
    loop Processing
        Worker-->>Queue: Update progress
        Queue-->>Backend: Progress event
        Backend-->>WebSocket: Broadcast
        WebSocket-->>Client: Update UI
    end
    
    Worker-->>Queue: Complete
    Queue-->>Backend: Result
    Backend-->>WebSocket: Final data
    WebSocket-->>Client: Display result
```

## Technology Decisions

### Frontend: Next.js 15

**Rationale:**
- **App Router**: Modern React patterns with server components
- **Performance**: Automatic code splitting and optimization
- **SEO**: Server-side rendering capabilities
- **Developer Experience**: Hot reload, TypeScript support

**Trade-offs:**
- ❌ Larger bundle size than vanilla React
- ❌ Learning curve for App Router
- ✅ Production-ready optimizations out of the box
- ✅ Excellent ecosystem support

### Backend: Express.js

**Rationale:**
- **Simplicity**: Minimal, flexible framework
- **Ecosystem**: Vast middleware availability
- **Performance**: Low overhead for I/O operations
- **Community**: Extensive documentation and support

**Trade-offs:**
- ❌ No built-in structure (requires discipline)
- ❌ Manual configuration needed
- ✅ Complete control over architecture
- ✅ Easy to understand and debug

### AI Services Integration

**OpenAI Whisper:**
- ✅ Industry-leading accuracy
- ✅ Multiple language support
- ❌ Cost at scale
- ❌ Network dependency

**Anthropic Claude:**
- ✅ Superior content understanding
- ✅ Consistent formatting
- ❌ API rate limits
- ❌ Potential latency

## Scalability Considerations

### Horizontal Scaling Strategy

```mermaid
graph TB
    subgraph "Load Balancer"
        LB[HAProxy/AWS ALB]
    end
    
    subgraph "Application Instances"
        APP1[App Instance 1]
        APP2[App Instance 2]
        APP3[App Instance N]
    end
    
    subgraph "Processing Workers"
        W1[Worker 1]
        W2[Worker 2]
        W3[Worker N]
    end
    
    subgraph "Shared Resources"
        REDIS[Redis Cluster]
        PG[PostgreSQL Primary]
        PG2[PostgreSQL Replica]
        S3B[S3 Bucket]
    end
    
    LB --> APP1
    LB --> APP2
    LB --> APP3
    
    APP1 --> REDIS
    APP2 --> REDIS
    APP3 --> REDIS
    
    APP1 --> W1
    APP2 --> W2
    APP3 --> W3
    
    W1 --> PG
    W2 --> PG
    W3 --> PG
    
    PG --> PG2
    
    W1 --> S3B
    W2 --> S3B
    W3 --> S3B
```

### Performance Optimization

1. **Caching Strategy**
   - Redis for session management
   - CDN for static assets
   - Browser caching for repeat visits
   - API response caching

2. **Database Optimization**
   - Connection pooling
   - Query optimization
   - Read replicas for scaling
   - Proper indexing

3. **Asset Optimization**
   - Image lazy loading
   - Code splitting
   - Tree shaking
   - Compression (gzip/brotli)

## Security Architecture

```mermaid
graph TD
    subgraph "Security Layers"
        WAF[Web Application Firewall]
        HTTPS[TLS/SSL Encryption]
        AUTH2[Authentication Layer]
        AUTHZ[Authorization Layer]
        VALID2[Input Validation]
        SAND[Sandboxed Execution]
    end
    
    subgraph "Security Features"
        RATE[Rate Limiting]
        CSRF[CSRF Protection]
        XSS[XSS Prevention]
        SQLI[SQL Injection Prevention]
        AUDIT[Audit Logging]
    end
    
    WAF --> HTTPS
    HTTPS --> AUTH2
    AUTH2 --> AUTHZ
    AUTHZ --> VALID2
    VALID2 --> SAND
    
    RATE --> WAF
    CSRF --> AUTH2
    XSS --> VALID2
    SQLI --> VALID2
    AUDIT --> AUTHZ
```

## Monitoring and Observability

### Metrics Collection

```mermaid
graph LR
    subgraph "Application Metrics"
        APP_M[App Metrics]
        API_M[API Metrics]
        PERF_M[Performance]
    end
    
    subgraph "Infrastructure Metrics"
        CPU[CPU Usage]
        MEM[Memory]
        DISK[Disk I/O]
        NET[Network]
    end
    
    subgraph "Business Metrics"
        USERS[Active Users]
        CONV[Conversions]
        ERROR_R[Error Rates]
    end
    
    subgraph "Monitoring Stack"
        PROM[Prometheus]
        GRAF[Grafana]
        ALERT[AlertManager]
    end
    
    APP_M --> PROM
    API_M --> PROM
    PERF_M --> PROM
    CPU --> PROM
    MEM --> PROM
    DISK --> PROM
    NET --> PROM
    USERS --> PROM
    CONV --> PROM
    ERROR_R --> PROM
    
    PROM --> GRAF
    PROM --> ALERT
```

## Deployment Architecture

### Container Strategy

```yaml
# Docker Compose Overview
services:
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    environment:
      - NODE_ENV=production
    
  backend:
    build: ./backend
    ports: ["3104:3104"]
    depends_on:
      - redis
      - postgres
    
  redis:
    image: redis:alpine
    volumes:
      - redis_data:/data
    
  postgres:
    image: postgres:15
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

### CI/CD Pipeline

```mermaid
graph LR
    subgraph "Development"
        DEV[Local Dev]
        TEST[Unit Tests]
        LINT[Linting]
    end
    
    subgraph "CI Pipeline"
        BUILD[Build]
        TEST2[Integration Tests]
        SCAN[Security Scan]
        DOCKER[Docker Build]
    end
    
    subgraph "CD Pipeline"
        STAGING[Staging Deploy]
        E2E[E2E Tests]
        PROD[Production Deploy]
        ROLLBACK[Rollback Ready]
    end
    
    DEV --> TEST
    TEST --> LINT
    LINT --> BUILD
    BUILD --> TEST2
    TEST2 --> SCAN
    SCAN --> DOCKER
    DOCKER --> STAGING
    STAGING --> E2E
    E2E --> PROD
    PROD --> ROLLBACK
```

## Disaster Recovery

### Backup Strategy

- **Database**: Daily automated backups with 30-day retention
- **File Storage**: S3 versioning and cross-region replication
- **Configuration**: Git-based configuration management
- **Secrets**: Encrypted vault with rotation policies

### Recovery Time Objectives

| Component | RTO | RPO | Strategy |
|-----------|-----|-----|----------|
| Frontend | 5 min | N/A | Multi-region CDN |
| API | 15 min | 1 hour | Auto-scaling groups |
| Database | 30 min | 15 min | Automated failover |
| File Storage | 5 min | 1 min | S3 replication |

## Future Architecture Considerations

### Microservices Migration Path

```mermaid
graph TD
    subgraph "Current Monolith"
        MONO[Monolithic Backend]
    end
    
    subgraph "Target Microservices"
        AUTH_SVC[Auth Service]
        UPLOAD_SVC[Upload Service]
        TRANS_SVC[Transcription Service]
        GEN_SVC[Generation Service]
        EXPORT_SVC[Export Service]
    end
    
    subgraph "Shared Infrastructure"
        MQ[Message Queue]
        DISC[Service Discovery]
        CONFIG[Config Service]
    end
    
    MONO -.->|Phase 1| AUTH_SVC
    MONO -.->|Phase 2| UPLOAD_SVC
    MONO -.->|Phase 3| TRANS_SVC
    MONO -.->|Phase 4| GEN_SVC
    MONO -.->|Phase 5| EXPORT_SVC
    
    AUTH_SVC --> MQ
    UPLOAD_SVC --> MQ
    TRANS_SVC --> MQ
    GEN_SVC --> MQ
    EXPORT_SVC --> MQ
    
    MQ --> DISC
    DISC --> CONFIG
```

### Serverless Considerations

**Candidates for Serverless:**
- Thumbnail generation
- PDF export
- Email notifications
- Webhook processing

**Not Suitable for Serverless:**
- WebSocket connections
- Long-running audio processing
- Database connections (connection pooling issues)

## Performance Benchmarks

### Load Testing Results

```mermaid
graph LR
    subgraph "Concurrent Users"
        U100[100 Users]
        U500[500 Users]
        U1000[1000 Users]
        U5000[5000 Users]
    end
    
    subgraph "Response Times"
        RT1[<200ms]
        RT2[<500ms]
        RT3[<1s]
        RT4[>1s]
    end
    
    U100 --> RT1
    U500 --> RT2
    U1000 --> RT3
    U5000 --> RT4
```

### Optimization Targets

| Metric | Current | Target | Priority |
|--------|---------|--------|----------|
| First Contentful Paint | 1.2s | <0.8s | High |
| Time to Interactive | 2.5s | <2.0s | High |
| API Response Time | 150ms | <100ms | Medium |
| Audio Processing | 18s | <15s | Low |
| Slide Generation | 32s | <25s | Medium |

---

## Conclusion

The Voice-to-Slide Generator architecture is designed for scalability, maintainability, and performance. The modular design allows for independent scaling of components and easy integration of new features or services. Regular architecture reviews ensure the system evolves to meet changing requirements while maintaining stability and performance.