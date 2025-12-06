# Routes

API route handlers organized by domain. Each domain has its own directory with HTTP method handlers separated into individual files.

## Structure

```
routes/
├── health/
│   ├── get.ts        # GET /health handler
│   ├── checks.ts     # Dependency health checks
│   ├── types.ts      # Type definitions
│   ├── index.ts      # Wires health routes
│   └── README.md
├── me/
│   ├── get.ts        # GET /api/me handler
│   ├── index.ts      # Wires me routes
│   └── README.md
├── index.ts          # Wires all route domains
└── README.md
```

## Architecture

### Strict SRP (Single Responsibility Principle)

Each file has exactly one responsibility:

- `get.ts` - Only handles GET requests
- `post.ts` - Only handles POST requests
- `patch.ts` - Only handles PATCH requests
- `delete.ts` - Only handles DELETE requests
- `index.ts` - Only wires routes together

### Adding a New Domain

Example: Adding `/users` routes

1. Create directory: `routes/users/`

2. Create handlers:
   ```
   users/
   ├── get.ts          # GET /users (list)
   ├── post.ts         # POST /users (create)
   ├── [id]/
   │   ├── get.ts      # GET /users/:id
   │   ├── patch.ts    # PATCH /users/:id
   │   ├── delete.ts   # DELETE /users/:id
   │   └── index.ts
   ├── index.ts
   └── README.md
   ```

3. Wire in `routes/index.ts`:
   ```typescript
   import { userRoutes } from "./users";
   routes.route("/users", userRoutes);
   ```

### Handler Pattern

Each handler file exports a single function:

```typescript
import type { Context } from "hono";

type ResponseType = {
  readonly field: string;
};

export function handlerName(c: Context): Response {
  const response: ResponseType = { field: "value" };
  return c.json(response, 200);
}
```

### Type Safety

- All response types must be `readonly`
- Use explicit status codes
- Return `Response` type from handlers
