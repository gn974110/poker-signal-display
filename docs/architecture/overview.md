# System Architecture

This document describes the overall architecture of the Poker Signal Display application.

## High-Level Architecture

The application follows a three-tier architecture pattern with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
├─────────────────────────────────────────────────────────────────┤
│                    Frontend (Vue.js)                           │
│                     Port: 3000                                 │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │   Views     │  │ Components  │  │   Store     │            │
│  │             │  │             │  │  (Pinia)    │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                 │
│               HTTP/HTTPS (Axios)                               │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Application Layer                          │
├─────────────────────────────────────────────────────────────────┤
│                    Backend (Node.js)                           │
│                     Port: 8000                                 │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │  Routes     │  │ Controllers │  │  Services   │            │
│  │             │  │             │  │             │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │ Middleware  │  │ Validation  │  │   Models    │            │
│  │             │  │             │  │             │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                 │
│                    MySQL Driver                                │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Data Layer                                │
├─────────────────────────────────────────────────────────────────┤
│                    Database (MySQL 8.0)                       │
│                     Port: 3306                                 │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │   Tables    │  │   Indexes   │  │ Constraints │            │
│  │             │  │             │  │             │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                 │
│                   Persistent Storage                           │
└─────────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### Frontend Layer (Client)

**Technology:** Vue.js 3.4+ with Vite
**Port:** 3000
**Responsibilities:**
- User interface rendering
- User interaction handling
- State management
- API communication
- Client-side routing

**Key Components:**
- **Views**: Page-level components
- **Components**: Reusable UI components
- **Store (Pinia)**: Centralized state management
- **Router**: Client-side navigation
- **Services**: API communication layer

### Backend Layer (Application)

**Technology:** Node.js 18+ with Express.js
**Port:** 8000
**Responsibilities:**
- Business logic processing
- API endpoint management
- Request validation
- Database operations
- Security enforcement

**Key Components:**
- **Routes**: HTTP endpoint definitions
- **Controllers**: Request/response handling
- **Services**: Business logic implementation
- **Middleware**: Cross-cutting concerns
- **Models**: Data structure definitions
- **Validation**: Input sanitization and validation

### Database Layer (Data)

**Technology:** MySQL 8.0
**Port:** 3306
**Responsibilities:**
- Data persistence
- Data integrity enforcement
- Query optimization
- Transaction management
- Backup and recovery

## Communication Patterns

### Frontend ↔ Backend Communication

- **Protocol:** HTTP/HTTPS
- **Format:** JSON
- **Library:** Axios
- **Pattern:** RESTful API

```javascript
// Example API call from frontend
const response = await axios.get('/api/signals');
```

### Backend ↔ Database Communication

- **Protocol:** MySQL Protocol
- **Library:** mysql2
- **Pattern:** Connection pooling with prepared statements

```javascript
// Example database query
const [rows] = await pool.execute(
  'SELECT * FROM signals WHERE status = ?',
  ['active']
);
```

## Design Principles

### Separation of Concerns
Each layer has distinct responsibilities and doesn't directly interact with non-adjacent layers.

### Single Responsibility
Each component has a single, well-defined purpose.

### Dependency Inversion
Higher-level modules don't depend on lower-level modules. Both depend on abstractions.

### API-First Design
The backend exposes a well-defined API that can be consumed by multiple clients.

## Security Architecture

### Frontend Security
- Input sanitization
- XSS protection
- CSRF protection
- Secure HTTP headers

### Backend Security
- Request validation with Joi
- SQL injection prevention
- Security headers with Helmet
- CORS configuration

### Infrastructure Security
- Container isolation with Docker
- Network segmentation
- Environment variable protection
- Health monitoring

## Scalability Considerations

### Horizontal Scaling
- Stateless application design
- Database connection pooling
- Load balancer ready

### Vertical Scaling
- Efficient resource utilization
- Memory management
- CPU optimization

### Caching Strategy
- Browser caching for static assets
- HTTP caching headers
- Future: Redis for session storage

## Monitoring and Observability

### Health Checks
- Application health endpoints
- Database connectivity checks
- Service dependency verification

### Logging
- Structured logging with Morgan
- Error tracking
- Performance monitoring

### Metrics
- Response time tracking
- Error rate monitoring
- Resource utilization

## Data Flow

### Signal Creation Flow

```
1. User fills form in Frontend
2. Frontend validates input
3. Frontend sends POST request to Backend
4. Backend validates request with Joi
5. Backend processes business logic
6. Backend saves to Database
7. Database returns created record
8. Backend returns response to Frontend
9. Frontend updates UI with new signal
```

### Signal Display Flow

```
1. Frontend requests signals on page load
2. Backend queries Database for signals
3. Database returns signal data
4. Backend formats and returns data
5. Frontend renders signals in UI
6. User can interact with displayed signals
```

## Technology Choices

### Why Vue.js?
- Progressive framework
- Great developer experience
- Strong ecosystem
- Good performance

### Why Node.js + Express?
- JavaScript full-stack
- Large ecosystem
- Good performance for I/O operations
- Easy deployment

### Why MySQL?
- ACID compliance
- Strong consistency
- Mature ecosystem
- Good performance for structured data

### Why Docker?
- Consistent environments
- Easy deployment
- Scalability
- Development efficiency

## Future Architecture Considerations

### Microservices
Consider splitting into microservices when:
- Team size grows
- Different scaling requirements
- Technology diversity needs

### Real-time Features
- WebSocket integration for live updates
- Server-sent events for notifications
- Real-time signal status updates

### Caching Layer
- Redis for session storage
- Application-level caching
- Database query caching

### Message Queue
- For background job processing
- For service decoupling
- For improved reliability

---

**Last Updated:** September 2024