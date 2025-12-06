# Exercise Feature

Complete exercise session UI for Ponderless learning platform.

## Overview

This feature provides the full exercise session experience including:
- Session creation and management
- 7 exercise type renderers
- Progress tracking
- Hint system
- Review and results screens

## Usage

```tsx
import {
  ExerciseSessionPage,
  useExerciseSession,
  SessionProvider,
} from '@/components/features/exercise';

// Full session page
<ExerciseSessionPage
  exerciseIds={['ex1', 'ex2', 'ex3']}
  entryPoint="module_practice"
  moduleId="mod123"
  onComplete={() => navigate('/dashboard')}
  onAbandon={() => navigate('/modules')}
/>

// Or use the hook directly
const {
  session,
  currentExercise,
  submitAttempt,
  nextExercise,
} = useExerciseSession({ sessionId: 'sess123' });
```

## Structure

```
exercise/
├── controls/          # Submit, hint, timer controls
├── hooks/             # Session management hooks
├── page/              # Full page components
├── progress/          # Progress bar component
├── renderers/         # 7 exercise type renderers
├── review/            # Results and review screens
├── services/          # API service functions
├── session/           # Session context provider
├── exercise.types.ts  # Shared type definitions
└── index.ts           # Public API exports
```

## Exercise Types

| Type | Description | Renderer |
|------|-------------|----------|
| `multiple_choice` | Single or multi-select options | `MultipleChoiceRenderer` |
| `open_ended` | Free text response | `OpenEndedRenderer` |
| `scenario` | Context-based with collapsible | `ScenarioRenderer` |
| `ranking` | Drag-and-drop ordering | `RankingRenderer` |
| `matching` | Pair connections | `MatchingRenderer` |
| `reflection` | Guided prompts | `ReflectionRenderer` |
| `timed_decision` | Countdown timer | `TimedDecisionRenderer` |

## Hooks

### `useExerciseSession`

Full session management with navigation and submission.

```tsx
const {
  session,           // Current session data
  exercises,         // All exercises in session
  currentExercise,   // Current exercise
  currentIndex,      // Current position (0-based)
  hintsUsed,         // Map of hints used per exercise
  isLoading,         // Loading state
  isSubmitting,      // Submission in progress
  error,             // Error message if any
  submitAttempt,     // Submit answer
  skipExercise,      // Skip current exercise
  nextExercise,      // Move to next
  completeSession,   // Mark session complete
  abandonSession,    // Abandon session
  useHint,           // Use a hint
} = useExerciseSession(options);
```

### `useSessionQuery`

Read-only session fetch by ID.

```tsx
const { data, isLoading, error } = useSessionQuery(sessionId);
```

### `useActiveSession`

Check for in-progress session.

```tsx
const { data } = useActiveSession({ moduleId: 'mod123' });
```

### `useCreateSession` / `useUpdateSession`

Mutations for session lifecycle.

## Components

### Page Components

- `ExerciseSessionPage` - Full orchestration component
- `SessionHeader` - Progress bar with pause/abandon
- `ExerciseView` - Single exercise display with controls

### Control Components

- `SubmitButton` - Submit/Continue button
- `HintButton` - Progressive hint reveal
- `ExerciseTimer` - Countdown or elapsed timer
- `ExerciseControlsBar` - Combined control bar

### Review Components

- `SessionResults` - Full results page
- `SessionSummary` - Stats grid
- `ScoreDisplay` - Circular score indicator
- `ReviewList` - Expandable exercise list
- `ExerciseReviewItem` - Single review item

### Progress Components

- `SessionProgressBar` - Visual progress with markers

## Related

- [Controls](./controls/README.md)
- [Renderers](./renderers/README.md)
- [Review](./review/README.md)
- [Progress](./progress/README.md)
- [Page](./page/README.md)
