# Docker Setup and Usage

This document provides comprehensive information about the Docker configuration and usage for the Poker Signal Display application.

## Overview

The application is fully containerized using Docker and Docker Compose, providing:
- Consistent development environments
- Easy deployment across different platforms
- Service isolation and dependency management
- Built-in health monitoring

## Prerequisites

### Required Software

- **Docker**: Version 20.0 or later
- **Docker Compose**: Version 2.0 or later

### Installation

#### macOS
```bash
# Install Docker Desktop
brew install docker --cask
```

#### Ubuntu/Debian
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt-get update
sudo apt-get install docker-compose-plugin
```

#### Windows
Download and install Docker Desktop from [docker.com](https://www.docker.com/products/docker-desktop/)

## Docker Architecture

The application consists of three main services:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Docker Network: poker-network               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │  frontend   │  │   backend   │  │    mysql    │            │
│  │   :3000     │  │    :8000    │  │    :3306    │            │
│  │             │  │             │  │             │            │
│  │ Vue.js +    │  │ Node.js +   │  │ MySQL 8.0   │            │
│  │ Vite        │  │ Express     │  │             │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│         │                 │                 │                  │
│         └─────────────────┼─────────────────┘                  │
│                           │                                    │
│                           ▼                                    │
│                  ┌─────────────┐                               │
│                  │  Volume:    │                               │
│                  │ mysql_data  │                               │
│                  └─────────────┘                               │
└─────────────────────────────────────────────────────────────────┘
```

## Service Configuration

### Frontend Service

**Image**: Custom build from `./frontend/Dockerfile`
**Port**: 3000 (exposed to host)
**Dependencies**: Backend service
**Volume Mounts**: Source code for development

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: Dockerfile
  ports:
    - "3000:3000"
  environment:
    - NODE_ENV=development
    - VITE_API_BASE_URL=http://localhost:8000
  volumes:
    - ./frontend:/app
    - /app/node_modules
  depends_on:
    backend:
      condition: service_healthy
```

### Backend Service

**Image**: Custom build from `./backend/Dockerfile`
**Port**: 8000 (exposed to host)
**Dependencies**: MySQL service
**Volume Mounts**: Source code for development

```yaml
backend:
  build:
    context: ./backend
    dockerfile: Dockerfile
  ports:
    - "8000:8000"
  environment:
    - NODE_ENV=development
    - PORT=8000
    - DB_HOST=mysql
    - DB_PORT=3306
    - DB_NAME=poker_signals
    - DB_USER=poker_user
    - DB_PASSWORD=poker_password
  volumes:
    - ./backend:/app
    - /app/node_modules
  depends_on:
    mysql:
      condition: service_healthy
```

### MySQL Service

**Image**: mysql:8.0 (official)
**Port**: 3306 (exposed to host)
**Volume**: Persistent data storage
**Initialization**: Custom SQL scripts

```yaml
mysql:
  image: mysql:8.0
  ports:
    - "3306:3306"
  environment:
    - MYSQL_ROOT_PASSWORD=root_password
    - MYSQL_DATABASE=poker_signals
    - MYSQL_USER=poker_user
    - MYSQL_PASSWORD=poker_password
  volumes:
    - mysql_data:/var/lib/mysql
    - ./docker/mysql/init:/docker-entrypoint-initdb.d
```

## Dockerfile Details

### Frontend Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000 || exit 1

# Start development server
CMD ["npm", "run", "dev"]
```

### Backend Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

# Start application
CMD ["npm", "start"]
```

## Docker Compose Commands

### Basic Operations

#### Start All Services
```bash
# Start in background
docker-compose up -d

# Start with logs visible
docker-compose up

# Force rebuild and start
docker-compose up --build
```

#### Stop Services
```bash
# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Stop and remove everything (including images)
docker-compose down --rmi all -v
```

#### View Service Status
```bash
# Check service status
docker-compose ps

# View service logs
docker-compose logs

# Follow logs for specific service
docker-compose logs -f frontend
```

### Development Workflow

#### Initial Setup
```bash
# Clone repository
git clone <repository-url>
cd poker-signal-display

# Copy environment files
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env

# Start services
docker-compose up
```

#### Day-to-Day Development
```bash
# Start services in background
docker-compose up -d

# View logs
docker-compose logs -f

# Restart specific service
docker-compose restart backend

# Execute commands in running container
docker-compose exec backend npm test
docker-compose exec frontend npm run lint
```

#### Cleanup
```bash
# Stop services
docker-compose down

# Remove orphaned containers
docker-compose down --remove-orphans

# Clean up everything
docker-compose down -v --rmi all
docker system prune -af
```

## Health Checks

All services include health checks to ensure proper startup and operation:

### Frontend Health Check
- **Endpoint**: HTTP GET to `http://localhost:3000`
- **Interval**: 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 3

### Backend Health Check
- **Endpoint**: HTTP GET to `http://localhost:8000/health`
- **Interval**: 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 3

### MySQL Health Check
- **Command**: `mysqladmin ping`
- **Interval**: 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 5

### Checking Health Status
```bash
# View health status
docker-compose ps

# Detailed health information
docker inspect <container_name> | grep -A 10 "Health"
```

## Volume Management

### Persistent Data

#### MySQL Data Volume
```bash
# List volumes
docker volume ls

# Inspect volume
docker volume inspect poker-mysql-data

# Backup volume
docker run --rm -v poker-mysql-data:/data -v $(pwd):/backup alpine tar czf /backup/mysql-backup.tar.gz -C /data .

# Restore volume
docker run --rm -v poker-mysql-data:/data -v $(pwd):/backup alpine tar xzf /backup/mysql-backup.tar.gz -C /data
```

### Development Volumes

Source code is mounted as volumes for development:
- `./frontend:/app` - Frontend source code
- `./backend:/app` - Backend source code
- `/app/node_modules` - Exclude node_modules from host

## Environment Variables

### Docker Compose Environment
```env
# .env file
COMPOSE_PROJECT_NAME=poker-signal-display
MYSQL_ROOT_PASSWORD=root_password
MYSQL_DATABASE=poker_signals
MYSQL_USER=poker_user
MYSQL_PASSWORD=poker_password
```

### Service-Specific Environment

#### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_TITLE=Poker Signal Display
```

#### Backend (.env)
```env
NODE_ENV=development
PORT=8000
DB_HOST=mysql
DB_PORT=3306
DB_NAME=poker_signals
DB_USER=poker_user
DB_PASSWORD=poker_password
```

## Networking

### Internal Network
- **Name**: `poker-network`
- **Driver**: bridge
- **Purpose**: Service-to-service communication

### Service Discovery
Services can communicate using service names:
- Frontend → Backend: `http://backend:8000`
- Backend → MySQL: `mysql:3306`

### Port Mapping
- Frontend: `localhost:3000` → `container:3000`
- Backend: `localhost:8000` → `container:8000`
- MySQL: `localhost:3306` → `container:3306`

## Troubleshooting

### Common Issues

#### Services Won't Start
```bash
# Check logs
docker-compose logs

# Check specific service
docker-compose logs backend

# Rebuild images
docker-compose build --no-cache
docker-compose up
```

#### Port Conflicts
```bash
# Check what's using ports
lsof -i :3000
lsof -i :8000
lsof -i :3306

# Stop conflicting services
sudo systemctl stop mysql
sudo service nginx stop
```

#### Database Connection Issues
```bash
# Check MySQL is running
docker-compose ps mysql

# Check MySQL logs
docker-compose logs mysql

# Connect to MySQL directly
docker-compose exec mysql mysql -u poker_user -p poker_signals
```

#### Volume Issues
```bash
# Remove and recreate volumes
docker-compose down -v
docker-compose up

# Check volume permissions
docker-compose exec backend ls -la /app
```

### Debug Commands

#### Container Information
```bash
# List all containers
docker ps -a

# Inspect container
docker inspect <container_name>

# Execute shell in container
docker-compose exec backend sh
docker-compose exec mysql bash
```

#### Network Information
```bash
# List networks
docker network ls

# Inspect network
docker network inspect poker-signal-network

# Test connectivity between services
docker-compose exec frontend ping backend
docker-compose exec backend ping mysql
```

## Production Considerations

### Production Docker Compose

Create `docker-compose.prod.yml`:
```yaml
version: '3.8'

services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    restart: unless-stopped

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    restart: unless-stopped

  mysql:
    image: mysql:8.0
    restart: unless-stopped
    volumes:
      - mysql_data:/var/lib/mysql
```

### Security Hardening
- Use non-root users in containers
- Remove development tools from production images
- Use secrets management for sensitive data
- Enable Docker security scanning

### Performance Optimization
- Multi-stage builds for smaller images
- Layer caching optimization
- Resource limits and reservations
- Health check tuning

---

**Last Updated:** September 2024