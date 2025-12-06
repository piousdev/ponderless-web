# API Client

Type-safe fetch wrapper for making requests to the backend API.

## Features

- Automatic JSON serialization/deserialization
- Credentials included for cookie-based auth (same-origin)
- Type-safe request/response handling
- Query parameter support
- Timeout support (default 30s)
- Custom error class with status, code, and details

## Usage

### Basic GET Request

```tsx
import { api } from '@/lib/api';

const user = await api<User>('/users/1');
```

### POST Request with Body

```tsx
import { api } from '@/lib/api';

const newUser = await api<User>('/users', {
  method: 'POST',
  body: { name: 'John', email: 'john@example.com' },
});
```

### Using Convenience Methods

```tsx
import { apiClient } from '@/lib/api';

// GET
const users = await apiClient.get<User[]>('/users');

// POST
const user = await apiClient.post<User>('/users', { name: 'John' });

// PUT
await apiClient.put<User>('/users/1', { name: 'Jane' });

// PATCH
await apiClient.patch<User>('/users/1', { name: 'Jane' });

// DELETE
await apiClient.delete('/users/1');
```

### With Query Parameters

```tsx
import { api } from '@/lib/api';

const results = await api<SearchResult[]>('/search', {
  params: { q: 'query', page: 1, limit: 10 },
});
```

### Error Handling

```tsx
import { api, ApiClientError } from '@/lib/api';

try {
  const user = await api<User>('/users/1');
} catch (error) {
  if (error instanceof ApiClientError) {
    console.error('Status:', error.status);
    console.error('Code:', error.code);
    console.error('Message:', error.message);
    console.error('Details:', error.details);
  }
}
```

## Types

| Type | Description |
|------|-------------|
| `ApiResponse<T>` | Success response wrapper with `data` field |
| `ApiError` | Error response with `error`, `code`, `details` |
| `ApiRequestOptions` | Request options (method, body, headers, params, timeout) |
| `PaginationParams` | Pagination query params (page, limit) |
| `PaginatedResponse<T>` | Paginated list response |

## Configuration

The API base URL is configured via environment variable:

- `PUBLIC_API_URL` - defaults to `/api` for same-origin proxy pattern

## Related

- [Auth Client](../auth/README.md) - Authentication client
