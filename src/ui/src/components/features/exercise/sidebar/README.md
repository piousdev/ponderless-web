# Exercise Sidebar

Contextual sidebar component that displays exercise metadata, progress tracking, and learning objectives during exercise sessions.

## Usage

```tsx
import { ExerciseSidebar } from '@/components/features/exercise/sidebar';

<ExerciseSidebar
  exercise={currentExercise}
  session={session}
  currentIndex={0}
  totalExercises={5}
  elapsedSeconds={120}
/>
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| exercise | SessionExercise | Yes | - | The current exercise being displayed |
| session | ExerciseSession | Yes | - | The active session data |
| currentIndex | number | Yes | - | Current exercise index (0-based) |
| totalExercises | number | Yes | - | Total exercises in the session |
| elapsedSeconds | number | No | - | Time elapsed in seconds |
| isOpen | boolean | No | - | Controlled open state (mobile) |
| onToggle | () => void | No | - | Callback when sidebar is toggled |
| className | string | No | - | Additional CSS classes |

## Responsive Behavior

The sidebar has three responsive breakpoints:

- **Desktop (xl+)**: Fixed sidebar on the right side of the page
- **Tablet (lg)**: Floating action button that opens a Sheet drawer
- **Mobile (<lg)**: Floating action button that opens a Sheet drawer (wider)

## Sub-components

### CollapsibleSidebar

An alternative sidebar variant that can be collapsed on desktop:

```tsx
import { CollapsibleSidebar } from '@/components/features/exercise/sidebar';

<CollapsibleSidebar
  exercise={currentExercise}
  session={session}
  currentIndex={0}
  totalExercises={5}
/>
```

## Content Sections

The sidebar displays:

1. **Exercise Type** - Icon and description of the exercise format
2. **Quick Stats** - Estimated time and points
3. **Difficulty** - Difficulty badge and level indicator
4. **Session Progress** - Progress bar and timer
5. **Module Info** - The module this exercise belongs to
6. **Success Criteria** - Learning objectives (for conjecture exercises)
7. **Tips** - Contextual hints from the exercise content
8. **About** - Exercise description
9. **Skill Focus** - Tags indicating skills being practiced

## Styling

The component uses:
- Tailwind CSS for responsive design
- shadcn/ui Card and Badge components
- Radix UI Sheet for mobile drawer
- ScrollArea for content overflow

## Related

- [ExerciseSessionPage](../page/README.md) - Parent component that integrates the sidebar
- [ExerciseView](../page/exercise-view.tsx) - Main exercise display component
