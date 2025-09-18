# Development Workflow

This document outlines the development workflow and best practices for the Poker Signal Display project.

## Overview

Our development workflow emphasizes:
- **Code Quality**: Consistent code standards and comprehensive testing
- **Collaboration**: Clear communication and review processes
- **Efficiency**: Streamlined development and deployment
- **Reliability**: Robust testing and validation

## Development Environment Setup

### Initial Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd poker-signal-display
   ```

2. **Setup environment files:**
   ```bash
   cp .env.example .env
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```

3. **Start development environment:**
   ```bash
   # Using Docker (recommended)
   docker-compose up

   # OR local development
   # Terminal 1: Start database
   docker-compose up mysql

   # Terminal 2: Start backend
   cd backend && npm install && npm run dev

   # Terminal 3: Start frontend
   cd frontend && npm install && npm run dev
   ```

4. **Verify setup:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - Database: localhost:3306

## Git Workflow

### Branch Strategy

We use a **feature branch workflow**:

```
main (production-ready code)
├── develop (integration branch)
├── feature/signal-management
├── feature/ui-improvements
├── bugfix/api-validation
└── hotfix/critical-security-fix
```

### Branch Naming Convention

- `feature/description` - New features
- `bugfix/description` - Bug fixes
- `hotfix/description` - Critical fixes
- `refactor/description` - Code refactoring
- `docs/description` - Documentation updates

### Workflow Steps

#### 1. Create Feature Branch
```bash
# Start from latest main
git checkout main
git pull origin main

# Create feature branch
git checkout -b feature/signal-management
```

#### 2. Make Changes
```bash
# Make your changes
# Write tests
# Update documentation

# Commit frequently with descriptive messages
git add .
git commit -m "feat: add signal creation endpoint"
```

#### 3. Push and Create PR
```bash
# Push branch
git push origin feature/signal-management

# Create Pull Request through GitHub UI
```

#### 4. Review and Merge
- Code review by team members
- Automated tests must pass
- Merge to main after approval

### Commit Message Convention

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

#### Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Formatting, missing semicolons, etc.
- `refactor`: Code change that neither fixes bug nor adds feature
- `test`: Adding missing tests
- `chore`: Changes to build process or auxiliary tools

#### Examples:
```bash
feat: add poker signal CRUD operations
fix: resolve database connection timeout
docs: update API documentation
style: format code with prettier
refactor: extract signal validation logic
test: add unit tests for signal service
chore: update dependencies
```

## Code Standards

### Frontend (Vue.js)

#### Code Style
- Use **Composition API** for new components
- Follow **Vue.js Style Guide**
- Use **TypeScript** for type safety (future enhancement)

#### Component Structure
```vue
<template>
  <!-- Template content -->
</template>

<script setup>
// Imports
// Props
// Reactive data
// Computed properties
// Methods
// Lifecycle hooks
</script>

<style scoped>
/* Component-specific styles */
</style>
```

#### Best Practices
- Keep components small and focused
- Use props for parent-child communication
- Use events for child-parent communication
- Implement proper error handling
- Write component tests

### Backend (Node.js)

#### Code Style
- Use **ES6+ features**
- Follow **Airbnb JavaScript Style Guide**
- Use **async/await** for asynchronous operations

#### Project Structure
```
src/
├── controllers/    # Request handlers
├── services/      # Business logic
├── models/        # Data models
├── middleware/    # Express middleware
├── routes/        # Route definitions
├── validation/    # Request validation
├── utils/         # Utility functions
└── tests/         # Test files
```

#### Best Practices
- Separate concerns (routes, controllers, services)
- Use middleware for cross-cutting concerns
- Implement proper error handling
- Validate all inputs
- Write comprehensive tests

### Database

#### Best Practices
- Use prepared statements
- Implement proper indexing
- Follow naming conventions
- Document schema changes
- Use migrations for schema updates

## Testing Strategy

### Testing Pyramid

```
    ┌─────────────────┐
    │   E2E Tests     │  ← Few, high-confidence
    │     (Slow)      │
    ├─────────────────┤
    │ Integration     │  ← Some, API + DB
    │     Tests       │
    ├─────────────────┤
    │   Unit Tests    │  ← Many, fast feedback
    │     (Fast)      │
    └─────────────────┘
```

### Frontend Testing

#### Unit Tests
```bash
# Run tests
cd frontend
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

#### Test Structure
```javascript
// Component test example
import { mount } from '@vue/test-utils'
import SignalCard from '@/components/SignalCard.vue'

describe('SignalCard', () => {
  it('displays signal name correctly', () => {
    const signal = { name: 'Test Signal', description: 'Test description' }
    const wrapper = mount(SignalCard, { props: { signal } })

    expect(wrapper.text()).toContain('Test Signal')
  })
})
```

### Backend Testing

#### Unit Tests
```bash
# Run tests
cd backend
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

#### Test Structure
```javascript
// API test example
describe('POST /api/signals', () => {
  it('should create a new signal', async () => {
    const newSignal = {
      name: 'Test Signal',
      description: 'Test description'
    }

    const response = await request(app)
      .post('/api/signals')
      .send(newSignal)
      .expect(201)

    expect(response.body.data.name).toBe('Test Signal')
  })
})
```

### Integration Testing

#### API Integration Tests
```bash
# Start test environment
docker-compose -f docker-compose.test.yml up

# Run integration tests
npm run test:integration
```

## Code Review Process

### Review Checklist

#### General
- [ ] Code follows project conventions
- [ ] Commit messages are clear and descriptive
- [ ] No sensitive information in code
- [ ] Documentation is updated

#### Frontend
- [ ] Components are properly structured
- [ ] Props and events are well-defined
- [ ] Error handling is implemented
- [ ] Tests cover new functionality

#### Backend
- [ ] API endpoints follow REST conventions
- [ ] Input validation is implemented
- [ ] Error handling is comprehensive
- [ ] Database queries are optimized
- [ ] Tests cover new functionality

#### Database
- [ ] Schema changes are documented
- [ ] Migrations are provided
- [ ] Indexes are appropriate
- [ ] Data integrity is maintained

### Review Guidelines

#### For Authors
- Keep PRs small and focused
- Provide clear description
- Include relevant tests
- Update documentation
- Respond promptly to feedback

#### For Reviewers
- Be constructive and respectful
- Ask questions for clarity
- Suggest improvements
- Approve when satisfied
- Test locally when needed

## Development Tools

### Code Quality Tools

#### Frontend
```json
{
  "scripts": {
    "lint": "eslint . --ext .vue,.js,.jsx,.cjs,.mjs,.ts,.tsx,.cts,.mts --fix",
    "format": "prettier --write src/",
    "type-check": "vue-tsc --noEmit"
  }
}
```

#### Backend
```json
{
  "scripts": {
    "lint": "eslint . --fix",
    "format": "prettier --write .",
    "type-check": "tsc --noEmit"
  }
}
```

### Pre-commit Hooks

Setup pre-commit hooks to ensure code quality:

```bash
# Install husky
npm install --save-dev husky

# Setup pre-commit hook
npx husky add .husky/pre-commit "npm run lint && npm test"
```

## Debugging

### Frontend Debugging

#### Vue DevTools
- Install Vue DevTools browser extension
- Inspect component state and props
- Monitor Pinia store state

#### Browser DevTools
```javascript
// Debug in component
console.log('Debug info:', { data, props })

// Use debugger statement
debugger; // Execution will pause here
```

### Backend Debugging

#### Node.js Debugging
```bash
# Start with debugger
node --inspect server.js

# Or with nodemon
nodemon --inspect server.js
```

#### Logging
```javascript
// Use structured logging
const logger = require('./utils/logger')

logger.info('Processing signal creation', { signalId, userId })
logger.error('Database error', { error: err.message, stack: err.stack })
```

### Database Debugging

#### Query Logging
```javascript
// Enable query logging in development
const pool = mysql.createPool({
  // ... other config
  debug: process.env.NODE_ENV === 'development'
})
```

#### Direct Database Access
```bash
# Connect to database
docker-compose exec mysql mysql -u poker_user -p poker_signals

# View query logs
docker-compose logs mysql | grep -i select
```

## Performance Monitoring

### Frontend Performance

#### Bundle Analysis
```bash
# Analyze bundle size
npm run build -- --analyze
```

#### Performance Metrics
- Use browser Performance tab
- Monitor Core Web Vitals
- Implement performance budgets

### Backend Performance

#### Response Time Monitoring
```javascript
// Add timing middleware
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    const duration = Date.now() - start
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      duration
    })
  })
  next()
})
```

#### Database Query Performance
```sql
-- Enable slow query log
SET GLOBAL slow_query_log = 'ON'
SET GLOBAL long_query_time = 1

-- Check slow queries
SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 10
```

## Deployment Process

### Development Deployment
```bash
# Deploy to development environment
git push origin develop

# Automated deployment via CI/CD
```

### Production Deployment
```bash
# Create release branch
git checkout -b release/v1.0.0

# Update version numbers
npm version patch

# Deploy to production
git push origin release/v1.0.0
```

## Best Practices Summary

### General
- Write clean, readable code
- Test thoroughly before committing
- Document important decisions
- Follow security best practices
- Monitor application performance

### Collaboration
- Communicate changes clearly
- Review code constructively
- Share knowledge with team
- Follow established conventions
- Be responsive to feedback

### Quality Assurance
- Automate testing and linting
- Use type checking when possible
- Implement proper error handling
- Monitor application metrics
- Plan for scalability

---

**Last Updated:** September 2024