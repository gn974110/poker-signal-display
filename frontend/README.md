# Poker Signal Display - Frontend

Vue.js frontend application for the Poker Signal Display system.

## Technology Stack

- **Vue 3** - Progressive JavaScript framework
- **Vite** - Fast build tool and dev server
- **Element Plus** - Vue 3 UI component library
- **Pinia** - State management
- **Vue Router** - Client-side routing
- **Axios** - HTTP client

## Project Structure

```
frontend/
├── src/
│   ├── components/     # Reusable Vue components
│   ├── views/         # Page-level components
│   ├── router/        # Vue Router configuration
│   ├── store/         # Pinia stores
│   ├── services/      # API service layer
│   ├── utils/         # Utility functions
│   └── assets/        # Static assets
├── public/            # Public static files
└── index.html         # Main HTML template
```

## Development

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

1. Install dependencies:
```bash
npm install
```

2. Copy environment file:
```bash
cp .env.example .env
```

3. Start development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Available Scripts

- `npm run dev` - Start development server on port 3000
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## Features

- **Home Dashboard** - System overview and statistics
- **Signal Management** - CRUD operations for poker signals
- **Data Analysis** - Charts and analytics dashboard
- **Responsive Design** - Mobile-friendly UI
- **Real-time Updates** - Live data synchronization

## API Integration

The frontend communicates with the backend API running on port 8000. API calls are handled through the service layer in `src/services/api.js`.

## State Management

Uses Pinia for state management with the following stores:
- `signalStore` - Manages signal data and operations
- `appStore` - Global application state (loading, errors, theme)

## Routing

Vue Router handles client-side navigation:
- `/` - Home dashboard
- `/signals` - Signal management page
- `/analysis` - Data analysis dashboard

## Development Notes

- Auto-imports are configured for Vue 3 Composition API and Element Plus
- Path alias `@` points to `src/` directory
- API proxy configured to forward `/api/*` requests to backend
- ESLint and Prettier configured for code quality