# Health Routes

Health check endpoint for monitoring, load balancer probes, and diagnostics.

## Structure

```
health/
├── get.ts      # GET /health handler
├── checks.ts   # Dependency health checks (database, etc.)
├── types.ts    # Type definitions
├── index.ts    # Route wiring
└── README.md
```

## Endpoints

### GET /health

Returns full server health diagnostics.

**Response:**

```json
{
  "status": "ok",
  "version": "0.1.0",
  "timestamp": "Tuesday, December 2, 2025 at 07:45:54 AM GMT+1",
  "uptime": "3m 42s",
  "memory": {
    "heapUsed": "14.00 MB",
    "heapTotal": "17.10 MB",
    "rss": "62.14 MB"
  },
  "dependencies": {
    "database": "ok"
  }
}
```

**Fields:**

| Field | Description |
|-------|-------------|
| `status` | `ok` or `degraded` (if any dependency fails) |
| `version` | App version from package.json (managed by Changesets) |
| `timestamp` | Human-readable date/time |
| `uptime` | Human-readable server uptime |
| `memory` | Heap and RSS memory usage |
| `dependencies.database` | Database connectivity status |

**Status Codes:**

- `200` - All dependencies healthy
- `503` - One or more dependencies failed (status: "degraded")

## Adding New Health Checks

Add checks in `checks.ts`:

```typescript
export async function checkRedis(): Promise<DependencyStatus> {
  try {
    await redis.ping();
    return "ok";
  } catch {
    return "error";
  }
}
```

Then add to `get.ts` response.

## Usage

Health routes are mounted at `/health` in the main app.
