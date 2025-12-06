# Exercise Hooks

React hooks for exercise session management.

## Overview

Hooks for fetching, creating, updating, and managing exercise sessions using React Query.

## Usage

```tsx
import {
  useExerciseSession,
  useSessionQuery,
  useActiveSession,
  useCreateSession,
  useUpdateSession,
} from '@/components/features/exercise';

// Full session management
const {
  session,
  currentExercise,
  submitAttempt,
  nextExercise,
} = useExerciseSession({ sessionId: 'sess123' });

// Read-only session fetch
const { data, isLoading } = useSessionQuery('sess123');

// Check for active session
const { data: active } = useActiveSession({ moduleId: 'mod123' });
```

## Hooks

### useExerciseSession

Full session management with navigation and submission.

**Options:**
| Option | Type | Description |
|--------|------|-------------|
| sessionId | string | Resume existing session |
| exerciseIds | string[] | Create new session |
| entryPoint | SessionEntryPoint | Entry point type |
| moduleId | string | Associated module |
| dailyAssignmentId | string | Daily assignment |

**Returns:**
| Property | Type | Description |
|----------|------|-------------|
| session | ExerciseSession \| null | Session data |
| exercises | SessionExercise[] | All exercises |
| currentExercise | SessionExercise \| null | Current exercise |
| currentIndex | number | Current position |
| hintsUsed | Map<string, number> | Hints per exercise |
| isLoading | boolean | Loading state |
| isSubmitting | boolean | Submission state |
| error | string \| null | Error message |
| submitAttempt | (id, response) => Promise | Submit answer |
| skipExercise | (id) => Promise | Skip exercise |
| nextExercise | () => void | Move to next |
| completeSession | () => Promise | Mark complete |
| abandonSession | () => Promise | Abandon session |
| useHint | (id) => void | Use a hint |

### useSessionQuery

Read-only session fetch by ID.

```tsx
const {
  data,      // FullSessionResponse
  isLoading,
  error,
} = useSessionQuery(sessionId);
```

### useActiveSession

Check for in-progress session with optional filters.

```tsx
const { data } = useActiveSession({
  moduleId: 'mod123',
  entryPoint: 'module_practice',
});
```

### useCreateSession

Mutation for creating new sessions.

```tsx
const { mutate, isPending } = useCreateSession();

mutate({
  exerciseIds: ['ex1', 'ex2'],
  entryPoint: 'module_practice',
  moduleId: 'mod123',
});
```

### useUpdateSession

Mutation for updating session state.

```tsx
const { mutate } = useUpdateSession(sessionId);

mutate({ status: 'completed' });
```

### useOptimisticSessionUpdate

Optimistic cache updates for immediate UI feedback.

```tsx
const { updateProgress, invalidate } = useOptimisticSessionUpdate(sessionId);

// Optimistic update
updateProgress({ completedCount: 5 });

// Revert on error
invalidate();
```

## Query Keys

```typescript
import { sessionKeys } from '@/components/features/exercise';

sessionKeys.all           // ['exercise-sessions']
sessionKeys.lists()       // ['exercise-sessions', 'list']
sessionKeys.list(filters) // ['exercise-sessions', 'list', filters]
sessionKeys.details()     // ['exercise-sessions', 'detail']
sessionKeys.detail(id)    // ['exercise-sessions', 'detail', id]
sessionKeys.active(params)// ['exercise-sessions', 'active', params]
```

## Cache Management

- Session detail cached for 30 seconds
- Active session cached for 1 minute
- No refetch on window focus during sessions
- Automatic cache invalidation on status changes
