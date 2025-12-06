# Exercise Controls

Control components for exercise interaction.

## Overview

Components for submitting answers, revealing hints, and tracking time during exercises.

## Usage

```tsx
import {
  ExerciseControlsBar,
  SubmitButton,
  HintButton,
  ExerciseTimer,
} from '@/components/features/exercise';

// Combined control bar (recommended)
<ExerciseControlsBar
  onSubmit={handleSubmit}
  onSkip={handleSkip}
  isSubmitting={isSubmitting}
  submitDisabled={!hasResponse}
  isLastExercise={isLast}
  hints={exercise.content.hints}
  hintsUsed={hintsUsed}
  onUseHint={handleUseHint}
/>

// Individual components
<SubmitButton
  onClick={handleSubmit}
  isSubmitting={isSubmitting}
  disabled={!hasResponse}
  isLastExercise={false}
/>

<HintButton
  hints={['First hint', 'Second hint']}
  hintsUsed={1}
  onUseHint={handleUseHint}
/>

<ExerciseTimer
  mode="countdown"
  initialSeconds={60}
  onTimeUp={handleTimeUp}
/>
```

## Components

### ExerciseControlsBar

Combined control bar with all exercise controls.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| onSubmit | () => void | Yes | Submit handler |
| onSkip | () => void | No | Skip handler |
| isSubmitting | boolean | No | Loading state |
| submitDisabled | boolean | No | Disable submit |
| isLastExercise | boolean | No | Show "Complete" text |
| hints | string[] | No | Available hints |
| hintsUsed | number | No | Hints revealed |
| onUseHint | () => void | No | Hint handler |
| hintsDisabled | boolean | No | Disable hints |

### SubmitButton

Submit/skip button with loading state.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| onClick | () => void | Yes | Click handler |
| isSubmitting | boolean | No | Show loader |
| disabled | boolean | No | Disable button |
| isLastExercise | boolean | No | "Complete" vs "Continue" |

### HintButton

Progressive hint reveal with collapsible content.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| hints | string[] | Yes | Available hints |
| hintsUsed | number | Yes | Count of revealed hints |
| onUseHint | () => void | Yes | Reveal next hint |
| disabled | boolean | No | Disable button |

### ExerciseTimer

Countdown or elapsed time display.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| mode | 'countdown' \| 'elapsed' | No | Timer mode |
| initialSeconds | number | No | Starting time |
| onTimeUp | () => void | No | Countdown complete |
| isPaused | boolean | No | Pause timer |
| showUrgency | boolean | No | Color change on low time |
| urgencyThreshold | number | No | Seconds for urgency |

## Accessibility

- All buttons have proper ARIA labels
- Loading states announced to screen readers
- Timer updates announced periodically
- Keyboard shortcuts supported
