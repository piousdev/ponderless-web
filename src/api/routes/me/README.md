# Me Routes

Protected routes for the current authenticated user.

## Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/me` | GET | Required | Get current user profile |

## Authentication

All routes in this module require authentication via the `requireAuth` middleware.
Unauthenticated requests receive a `401 Unauthorized` response.

## Response

### GET /api/me

**Success (200):**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "User Name",
  "emailVerified": true,
  "image": "https://...",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Unauthorized (401):**
```json
{
  "error": "Unauthorized"
}
```

## Usage Example

```typescript
// Frontend with auth client
const response = await fetch("/api/me", {
  credentials: "include", // Include cookies
});

if (response.ok) {
  const user = await response.json();
  console.log(user.name);
}
```
