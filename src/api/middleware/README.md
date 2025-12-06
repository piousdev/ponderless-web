# Middleware

Cross-cutting concerns for the API layer. Each file handles exactly one responsibility.

## Structure

```
middleware/
├── error-handler.ts   # Global error handling
├── logger.ts          # Request/response logging
├── cors.ts            # CORS configuration
├── index.ts           # Barrel exports
└── README.md
```

## Files

### error-handler.ts

Handles all errors thrown during request processing.

- `errorHandler`: Global error handler for `app.onError()`
- `notFoundHandler`: 404 handler for `app.notFound()`

Returns standardized JSON error responses:

```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "status": 400
  }
}
```

### logger.ts

Request/response logging using Hono's built-in logger.

- `requestLogger`: Middleware that logs incoming requests with timestamps

### cors.ts

Cross-Origin Resource Sharing configuration.

- `corsMiddleware`: Configured for Astro frontend on `localhost:3000`
- Allowed methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
- Credentials enabled for authentication

## Usage

Middleware is registered in `app.ts`. Do not import middleware directly in route handlers.

## Adding New Middleware

1. Create a new file with a single responsibility
2. Export a single middleware function
3. Add export to `index.ts`
4. Register in `app.ts`
