# Exercise Renderers

Components for rendering different exercise types.

## Overview

Each exercise type has a dedicated renderer component. The `ExerciseRenderer` component automatically selects the correct renderer based on `exercise.exerciseType`.

## Usage

```tsx
import { ExerciseRenderer } from '@/components/features/exercise';

// Auto-selects renderer based on exercise type
<ExerciseRenderer
  exercise={exercise}
  response={response}
  onResponseChange={setResponse}
  disabled={isSubmitting}
  showFeedback={hasSubmitted}
/>

// Or use specific renderer directly
import { MultipleChoiceRenderer } from '@/components/features/exercise';

<MultipleChoiceRenderer
  exercise={multipleChoiceExercise}
  response={response}
  onResponseChange={setResponse}
/>
```

## Renderers

### MultipleChoiceRenderer

Single or multi-select options with radio buttons or checkboxes.

**Response:**
```typescript
{
  selectedOptionId?: string;      // Single select
  selectedOptionIds?: string[];   // Multi select
}
```

### OpenEndedRenderer

Free text input with optional word count and character limit.

**Response:**
```typescript
{
  text?: string;
}
```

### ScenarioRenderer

Context-based exercise with collapsible scenario description.

**Response:**
```typescript
{
  selectedOptionId?: string;
  text?: string;
}
```

### RankingRenderer

Drag-and-drop ordering of items.

**Response:**
```typescript
{
  orderedItemIds?: string[];
}
```

### MatchingRenderer

Pair connections between two columns.

**Response:**
```typescript
{
  matches?: AttemptMatch[];
}
```

### ReflectionRenderer

Guided reflection with prompts.

**Response:**
```typescript
{
  text?: string;
}
```

### TimedDecisionRenderer

Quick decision with countdown timer.

**Response:**
```typescript
{
  selectedOptionId?: string;
  timeRemaining?: number;
}
```

## Registry

The renderer registry maps exercise types to components:

```typescript
import { rendererRegistry, getExerciseRenderer } from '@/components/features/exercise';

// Get renderer for type
const Renderer = getExerciseRenderer('multiple_choice');

// Access registry directly
const registry = rendererRegistry;
```

## Props

All renderers receive `ExerciseRendererProps`:

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| exercise | SessionExercise | Yes | Exercise data |
| response | AttemptResponse | Yes | Current response |
| onResponseChange | (response) => void | Yes | Response handler |
| disabled | boolean | No | Disable interactions |
| showFeedback | boolean | No | Show correct/incorrect |
| className | string | No | Additional styles |

## Accessibility

All renderers include:
- Proper ARIA labels and roles
- Keyboard navigation support
- Focus management
- Screen reader announcements
