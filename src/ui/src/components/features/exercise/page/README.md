# Exercise Page

Page-level components for exercise sessions.

## Overview

High-level components that orchestrate the full exercise session flow from start to completion.

## Usage

```tsx
import { ExerciseSessionPage } from '@/components/features/exercise';

// New session with exercise IDs
<ExerciseSessionPage
  exerciseIds={['ex1', 'ex2', 'ex3']}
  entryPoint="module_practice"
  moduleId="mod123"
  onComplete={() => navigate('/dashboard')}
  onAbandon={() => navigate('/modules')}
  onDashboard={() => navigate('/dashboard')}
/>

// Resume existing session
<ExerciseSessionPage
  sessionId="sess123"
  onComplete={() => navigate('/results')}
/>
```

## Components

### ExerciseSessionPage

Main orchestration component handling the full session lifecycle.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| sessionId | string | No | Resume session by ID |
| exerciseIds | string[] | No | Create new session |
| entryPoint | SessionEntryPoint | No | Entry point type |
| moduleId | string | No | Associated module |
| dailyAssignmentId | string | No | Daily assignment |
| onComplete | () => void | No | Session complete handler |
| onAbandon | () => void | No | Session abandon handler |
| onDashboard | () => void | No | Return to dashboard |

**States:**
1. Loading - Shows spinner
2. Error - Shows error message
3. No session - Shows "No session found"
4. Completed - Shows `SessionResults`
5. Active - Shows `SessionHeader` + `ExerciseView`

### SessionHeader

Header with progress bar and session controls.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| session | ExerciseSession | Yes | Session data |
| currentIndex | number | Yes | Current position |
| isPaused | boolean | No | Pause state |
| onPauseToggle | () => void | No | Toggle pause |
| onAbandon | () => void | No | Abandon handler |

### ExerciseView

Single exercise display with renderer and controls.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| exercise | SessionExercise | Yes | Exercise data |
| isLastExercise | boolean | Yes | Last in session |
| onSubmit | () => void | Yes | Submit handler |
| onSkip | () => void | No | Skip handler |
| onUseHint | () => void | No | Hint handler |
| hintsUsed | number | No | Hints revealed |
| isSubmitting | boolean | No | Loading state |
| submitDisabled | boolean | No | Disable submit |

## Session Flow

```
┌─────────────────┐
│     Loading     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     Error
│  Fetch Session  │────────────► Show Error
└────────┬────────┘
         │ Success
         ▼
┌─────────────────┐
│ Session Active? │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌───────┐ ┌──────────┐
│Active │ │Completed │
└───┬───┘ └────┬─────┘
    │          │
    ▼          ▼
ExerciseView  SessionResults
```

## Response Validation

`ExerciseView` validates responses before enabling submit:

| Exercise Type | Valid When |
|---------------|------------|
| multiple_choice | Option selected |
| open_ended | Text not empty |
| reflection | Text not empty |
| scenario | Option or text provided |
| ranking | Items ordered |
| matching | Pairs matched |
| timed_decision | Option selected |
