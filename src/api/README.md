# API

Hono-based API server running on Bun. Designed with strict Separation of Concerns (SOC) and Single Responsibility Principle (SRP).

## Quick Start

```bash
bun run dev:api
```

Server runs on `http://localhost:8000`

## Architecture

```
src/api/
├── db/                   # Database layer
│   ├── index.ts          # Drizzle client
│   └── schema.ts         # Database schema
├── middleware/           # Cross-cutting concerns
│   ├── error-handler.ts  # Global error handling
│   ├── billing.ts        # Subscription & feature access
│   ├── logger.ts         # Request logging
│   ├── cors.ts           # CORS configuration
│   └── index.ts          # Barrel exports
├── lib/                  # Shared utilities
│   ├── auth/             # Better Auth middleware
│   ├── validations/      # Zod schemas
│   └── utils/            # Formatters, helpers
├── routes/               # Route handlers by domain
│   ├── health/           # Health checks
│   ├── auth/             # Authentication (Better Auth)
│   ├── webhooks/         # Payment webhooks (Creem)
│   ├── billing/          # Subscription management
│   ├── modules/          # Learning modules
│   ├── exercises/        # Exercise content
│   ├── daily/            # Daily assignments
│   ├── integration/      # Integration exercises
│   └── index.ts          # Wires all domains
├── app.ts                # Hono app composition
├── server.ts             # Bun.serve() entrypoint
└── index.ts              # Public exports
```

## Design Principles

### Strict SRP

Each file has exactly one responsibility:

| File Type | Responsibility |
|-----------|----------------|
| `get.ts` | Handle GET requests only |
| `post.ts` | Handle POST requests only |
| `patch.ts` | Handle PATCH requests only |
| `delete.ts` | Handle DELETE requests only |
| `index.ts` | Wire/export only |
| `middleware/*.ts` | One concern each |

### Immutable Types

All response types use `readonly`:

```typescript
type Response = {
  readonly field: string;
};
```

### Environment Variables

Required in `.env`:

| Variable | Description |
|----------|-------------|
| `API_PORT` | Server port (default: 8000) |
| `FRONTEND_URL` | Frontend URL for CORS |

## Layers

### 1. Server Layer (`server.ts`)

Infrastructure only. Starts Bun server with the app.

### 2. App Layer (`app.ts`)

Composition only. Creates Hono app, registers middleware and routes.

### 3. Middleware Layer (`middleware/`)

Cross-cutting concerns. Each file handles one concern:

- Error handling
- Logging
- CORS
- (Future: Auth, Rate limiting, etc.)

### 4. Routes Layer (`routes/`)

Domain-organized handlers. Each domain has its own directory with HTTP method files.

## Adding New Routes

1. Create domain directory: `routes/users/`
2. Add method handlers: `get.ts`, `post.ts`, etc.
3. Add `index.ts` to wire routes
4. Add `README.md` documenting endpoints
5. Register in `routes/index.ts`

## API Endpoints

### Health & Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | No | Health check |
| * | `/api/auth/*` | No | Better Auth endpoints |

### Billing
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/billing/status` | Yes | Get subscription status |
| POST | `/api/billing/checkout` | Yes | Create checkout session |
| POST | `/api/billing/portal` | Yes | Create customer portal session |
| POST | `/api/webhooks/creem` | No | Creem payment webhooks |

### Modules
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/modules` | Optional | List modules (paginated, filterable by phase) |
| GET | `/api/modules/:slug` | Optional | Get module details + exercise counts |
| GET | `/api/modules/:slug/progress` | Yes | Get user's module progress |
| GET | `/api/modules/:slug/exercises` | Optional | List exercises in module |

### Exercises
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/exercises` | Optional | List exercises (paginated, filterable) |
| GET | `/api/exercises/:id` | Optional | Get exercise (extended content if premium) |

### Daily Assignments
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/daily` | Yes | Get today's assignment (auto-generates) |
| GET | `/api/daily/streak` | Yes | Get streak information |
| GET | `/api/daily/history` | Yes | Get past assignments (paginated) |
| GET | `/api/daily/history/:date` | Yes | Get assignment for specific date |
| POST | `/api/daily/:id/skip` | Yes | Skip an assignment |

### Integration Exercises
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/integration/current` | Yes | Get current week's integration |
| GET | `/api/integration/week/:date` | Yes | Get integration for specific week |
| GET | `/api/integration/available` | Yes | List unlocked integration exercises |

## Testing

```bash
# Health check
curl http://localhost:8000/health

# List modules
curl http://localhost:8000/api/modules

# Get module by slug
curl http://localhost:8000/api/modules/cognitive-biases
```

## Error Responses

All errors return standardized JSON:

```json
{
  "success": false,
  "error": {
    "message": "Description",
    "code": "ERROR_CODE",
    "status": 400
  }
}
```
