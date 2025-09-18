# Docker Configuration Guide

## Quick Start

### Development Environment
```bash
# Copy environment variables
cp .env.example .env

# Start development environment
./docker/scripts/start-dev.sh

# Or manually:
docker compose -f docker-compose.yml -f docker/docker-compose.dev.yml up --build
```

### Production Environment
```bash
# Configure environment variables
cp .env.example .env
# Edit .env with production values

# Start production environment
./docker/scripts/start-prod.sh

# Or manually:
docker compose -f docker-compose.yml -f docker/docker-compose.prod.yml up --build -d
```

## Services

### Frontend (Vue.js + Vite)
- **Port**: 3000
- **Development**: Hot reload with volume mounts
- **Production**: Multi-stage build with static file serving
- **Health Check**: HTTP check on port 3000

### Backend (Node.js + Express)
- **Port**: 8000
- **Development**: Nodemon with volume mounts
- **Production**: Production build with PM2
- **Health Check**: `/health` endpoint
- **Database**: MySQL connection with automatic retry

### MySQL Database
- **Port**: 3306
- **Database**: `poker_signals` (dev) / `poker_signals_prod` (prod)
- **Credentials**: See `.env.example`
- **Initialization**: Automatic schema and sample data
- **Persistence**: Named volumes for data

## Network Architecture

- **Network**: `poker-signal-network` (bridge)
- **Service Discovery**: Automatic DNS resolution between services
- **Security**: Isolated network, no external access except exposed ports

## Environment Variables

See `.env.example` for all available configuration options:
- Database credentials
- API URLs
- Port configurations
- Environment modes

## Development Features

- **Hot Reload**: Frontend and backend automatically reload on code changes
- **Volume Mounts**: Source code mounted for live development
- **Debug Mode**: Backend runs with debugging enabled
- **Database Access**: Direct MySQL access on localhost:3306

## Production Features

- **Resource Limits**: CPU and memory constraints
- **Restart Policies**: Automatic container restart on failure
- **Health Checks**: Comprehensive health monitoring
- **Security**: Non-root users, minimal attack surface
- **Optimization**: Multi-stage builds, compressed images

## Useful Commands

```bash
# View logs
docker compose logs -f [service_name]

# Stop services
docker compose down

# Rebuild specific service
docker compose build [service_name]

# Access database
docker compose exec mysql mysql -u poker_user -p poker_signals

# Access backend container
docker compose exec backend sh

# Access frontend container
docker compose exec frontend sh

# View running containers
docker compose ps

# Remove volumes (reset database)
docker compose down -v
```

## Troubleshooting

### Port Conflicts
If ports 3000, 8000, or 3306 are in use, modify the port mappings in `docker-compose.yml`.

### Permission Issues
Ensure Docker has proper permissions and the startup scripts are executable:
```bash
chmod +x docker/scripts/*.sh
```

### Database Connection Issues
- Verify MySQL container is healthy: `docker compose ps`
- Check logs: `docker compose logs mysql`
- Ensure environment variables match

### Build Issues
- Clear Docker cache: `docker system prune`
- Rebuild without cache: `docker compose build --no-cache`