#!/bin/bash

# Production startup script for Docker Compose

set -e

echo "🚀 Starting poker signal display production environment..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Please create one from .env.example and configure production values."
    exit 1
fi

# Build and start services
echo "🏗️  Building and starting services..."
docker-compose -f docker-compose.yml -f docker/docker-compose.prod.yml up --build -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be healthy..."
sleep 30
docker-compose ps

echo "✅ Production environment started successfully!"
echo ""
echo "🌐 Frontend: http://localhost:3000"
echo "🔗 Backend API: http://localhost:8000"
echo "🔗 Backend Health: http://localhost:8000/health"
echo ""
echo "📋 To view logs: docker-compose logs -f"
echo "🛑 To stop: docker-compose down"