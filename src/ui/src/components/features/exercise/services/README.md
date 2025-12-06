# Exercise Services

API service functions for exercise sessions.

## Overview

Functions for communicating with the exercise session API endpoints.

## Usage

```tsx
import {
  createSession,
  getSession,
  getActiveSession,
  updateSession,
  listSessions,
} from '@/components/features/exercise';

// Create new session
const response = await createSession({
  exerciseIds: ['ex1', 'ex2'],
  entryPoint: 'module_practice',
  moduleId: 'mod123',
});

// Fetch session with exercises
const { session, exercises } = await getSession('sess123');

// Check for active session
const active = await getActiveSession({ moduleId: 'mod123' });
```

## Functions

### createSession

Create a new exercise session.

```typescript
async function createSession(
  data: CreateSessionRequest
): Promise<SessionResponse>
```

**Request:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| exerciseIds | string[] | Yes | Exercises to include |
| entryPoint | SessionEntryPoint | No | Entry point type |
| moduleId | string | No | Associated module |
| dailyAssignmentId | string | No | Daily assignment |

**Response:**
```typescript
{
  session: ExerciseSession;
}
```

### getSession

Fetch session with full exercise details.

```typescript
async function getSession(
  sessionId: string
): Promise<FullSessionResponse>
```

**Response:**
```typescript
{
  session: ExerciseSession;
  exercises: SessionExercise[];
}
```

### getActiveSession

Check for in-progress session.

```typescript
async function getActiveSession(
  params?: { moduleId?: string; entryPoint?: string }
): Promise<SessionResponse | null>
```

### updateSession

Update session state.

```typescript
async function updateSession(
  sessionId: string,
  data: UpdateSessionRequest
): Promise<SessionResponse>
```

**Request:**
| Field | Type | Description |
|-------|------|-------------|
| status | SessionStatus | New status |
| currentIndex | number | Current position |
| completedCount | number | Completed count |
| score | number | Session score |

### listSessions

List sessions with optional filters.

```typescript
async function listSessions(
  params?: { status?: SessionStatus; limit?: number }
): Promise<{ sessions: ExerciseSession[] }>
```

## API Endpoints

| Function | Method | Endpoint |
|----------|--------|----------|
| createSession | POST | `/api/sessions` |
| getSession | GET | `/api/sessions/:id` |
| getActiveSession | GET | `/api/sessions/active` |
| updateSession | PATCH | `/api/sessions/:id` |
| listSessions | GET | `/api/sessions` |

## Error Handling

All functions throw on API errors. Handle with try/catch or React Query's error handling:

```typescript
try {
  const session = await getSession(id);
} catch (error) {
  // Handle error
}

// Or with React Query
const { error } = useSessionQuery(id);
```
