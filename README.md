# Poker Signal Display

A modern, real-time poker signal display application built with Vue.js, Node.js, and MySQL. This application allows users to display and manage poker signals in a clean, intuitive interface.

![Poker Signal Display](screenshot.webp)

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Development](#development)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Environment Variables](#environment-variables)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Real-time Signal Display**: Live updates of poker signals with responsive UI
- **Signal Management**: Create, update, and delete poker signals
- **User-friendly Interface**: Built with Element Plus for a modern, clean design
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **RESTful API**: Well-structured backend API with comprehensive validation
- **Docker Support**: Complete containerization for easy deployment
- **Health Monitoring**: Built-in health checks for all services

## Architecture

The application follows a three-tier architecture:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (Vue.js)      │────│   (Node.js)     │────│   (MySQL)       │
│   Port: 3000    │    │   Port: 8000    │    │   Port: 3306    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Technology Stack

**Frontend:**
- Vue.js 3.4+ with Composition API
- Vite for fast development and building
- Element Plus for UI components
- Pinia for state management
- Vue Router for navigation
- Axios for HTTP requests

**Backend:**
- Node.js 18+ with Express.js
- MySQL 8.0 for data persistence
- Joi for request validation
- Helmet for security
- Morgan for logging
- CORS support

**Infrastructure:**
- Docker & Docker Compose
- Health checks for all services
- Volume persistence for database
- Network isolation

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- MySQL 8.0+ (for local development)

### Using Docker (Recommended)

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd poker-signal-display
   ```

2. **Start all services:**
   ```bash
   docker-compose up
   ```

3. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - Database: localhost:3306

The application will be ready when all health checks pass (usually 1-2 minutes).

### Local Development Setup

1. **Clone and setup:**
   ```bash
   git clone <repository-url>
   cd poker-signal-display
   ```

2. **Setup environment variables:**
   ```bash
   cp .env.example .env
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```

3. **Start database:**
   ```bash
   docker-compose up mysql
   ```

4. **Install and start backend:**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

5. **Install and start frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Development

### Project Structure

```
poker-signal-display/
├── frontend/              # Vue.js frontend application
│   ├── src/              # Source code
│   ├── public/           # Static assets
│   ├── Dockerfile        # Frontend container config
│   └── package.json      # Frontend dependencies
├── backend/              # Node.js backend application
│   ├── src/              # Source code
│   ├── Dockerfile        # Backend container config
│   └── package.json      # Backend dependencies
├── database/             # Database configurations
│   └── init/            # Database initialization scripts
├── docker/              # Docker-related configurations
│   └── mysql/           # MySQL configurations
├── docs/                # Documentation
├── docker-compose.yml   # Multi-container Docker app
├── .env.example         # Environment variables template
└── README.md           # This file
```

### Development Workflow

1. **Create a new branch:**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** to the appropriate service (frontend/backend/database)

3. **Test your changes:**
   ```bash
   # Run backend tests
   cd backend && npm test

   # Run frontend tests
   cd frontend && npm test

   # Test with Docker
   docker-compose up --build
   ```

4. **Commit with conventional format:**
   ```bash
   git commit -m "feat: add new poker signal display feature"
   ```

### Available Scripts

**Frontend:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Lint code
- `npm run format` - Format code

**Backend:**
- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage

**Docker:**
- `docker-compose up` - Start all services
- `docker-compose up --build` - Rebuild and start services
- `docker-compose down` - Stop all services
- `docker-compose logs [service]` - View service logs

## API Documentation

### Base URL
```
http://localhost:8000
```

### Health Check
```
GET /health
Response: { "status": "OK", "timestamp": "2024-01-01T00:00:00.000Z" }
```

### Poker Signals

**Get all signals:**
```
GET /api/signals
Response: [{ "id": 1, "name": "Signal 1", "description": "...", "created_at": "..." }]
```

**Get signal by ID:**
```
GET /api/signals/:id
Response: { "id": 1, "name": "Signal 1", "description": "...", "created_at": "..." }
```

**Create new signal:**
```
POST /api/signals
Body: { "name": "Signal Name", "description": "Signal description" }
Response: { "id": 1, "name": "Signal Name", "description": "...", "created_at": "..." }
```

**Update signal:**
```
PUT /api/signals/:id
Body: { "name": "Updated Name", "description": "Updated description" }
Response: { "id": 1, "name": "Updated Name", "description": "...", "updated_at": "..." }
```

**Delete signal:**
```
DELETE /api/signals/:id
Response: { "message": "Signal deleted successfully" }
```

## Database Schema

### Signals Table
```sql
CREATE TABLE signals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## Environment Variables

### Root Level (.env)
```env
# Application
NODE_ENV=development

# Database
DB_HOST=mysql
DB_PORT=3306
DB_NAME=poker_signals
DB_USER=poker_user
DB_PASSWORD=poker_password
DB_ROOT_PASSWORD=root_password
```

### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_TITLE=Poker Signal Display
```

### Backend (.env)
```env
NODE_ENV=development
PORT=8000
DB_HOST=mysql
DB_PORT=3306
DB_NAME=poker_signals
DB_USER=poker_user
DB_PASSWORD=poker_password
```

## Testing

### Backend Testing
```bash
cd backend
npm test                    # Run all tests
npm run test:watch         # Run tests in watch mode
npm run test:coverage      # Run tests with coverage report
```

### Frontend Testing
```bash
cd frontend
npm test                    # Run all tests
npm run test:watch         # Run tests in watch mode
```

### Integration Testing
```bash
docker-compose up          # Start all services
# Run integration tests against running services
```

## Deployment

### Production Docker Build
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start production services
docker-compose -f docker-compose.prod.yml up -d
```

### Environment-specific Deployment

1. **Staging:**
   ```bash
   docker-compose -f docker-compose.staging.yml up -d
   ```

2. **Production:**
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

### Health Monitoring

All services include health checks:
- **Frontend**: HTTP check on port 3000
- **Backend**: HTTP check on `/health` endpoint
- **Database**: MySQL ping check

Monitor service health:
```bash
docker-compose ps
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- Use ESLint and Prettier for code formatting
- Follow conventional commit messages
- Write tests for new features
- Update documentation as needed

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions:
- Create an issue in the GitHub repository
- Check the [documentation](docs/) for detailed guides
- Review the API documentation above

---

Built with ❤️ using Vue.js, Node.js, and MySQL