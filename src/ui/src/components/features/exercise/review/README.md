# Exercise Review

Components for displaying session results and exercise review.

## Overview

Components for showing session completion results, scores, statistics, and detailed exercise review.

## Usage

```tsx
import {
  SessionResults,
  SessionSummary,
  ScoreDisplay,
  ReviewList,
} from '@/components/features/exercise';

// Full results page (recommended)
<SessionResults
  session={session}
  exercises={exercises}
  onContinue={() => navigate('/dashboard')}
  onRetry={() => navigate('/exercises/retry')}
/>

// Individual components
<ScoreDisplay
  score={85}
  size="lg"
  showPercentage
/>

<SessionSummary
  session={session}
  exercises={exercises}
/>

<ReviewList
  exercises={exercises}
  defaultExpanded={false}
/>
```

## Components

### SessionResults

Complete results page with celebration, summary, and review.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| session | ExerciseSession | Yes | Session data |
| exercises | SessionExercise[] | Yes | All exercises |
| onContinue | () => void | No | Continue handler |
| onRetry | () => void | No | Retry handler |

**Features:**
- Celebration message based on score
- Score display with circular indicator
- Statistics grid
- Expandable exercise review

### SessionSummary

Statistics grid showing session performance.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| session | ExerciseSession | Yes | Session data |
| exercises | SessionExercise[] | Yes | All exercises |

**Displays:**
- Overall score
- Exercises completed
- Time spent
- Accuracy percentage

### ScoreDisplay

Circular score indicator with gradient.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| score | number | Yes | Score (0-100) |
| size | 'sm' \| 'md' \| 'lg' | No | Display size |
| showPercentage | boolean | No | Show % symbol |
| showLabel | boolean | No | Show "Score" label |

### StatCard

Individual statistic display.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| label | string | Yes | Stat label |
| value | string \| number | Yes | Stat value |
| icon | LucideIcon | No | Icon component |

### ReviewList

Expandable list of exercise reviews.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| exercises | SessionExercise[] | Yes | Exercises to review |
| defaultExpanded | boolean | No | Start expanded |

### ExerciseReviewItem

Single exercise review with expandable details.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| exercise | SessionExercise | Yes | Exercise data |
| index | number | Yes | Display number |
| defaultExpanded | boolean | No | Start expanded |

## Score Thresholds

Celebration messages based on score:
- 90%+ - "Excellent work!"
- 70%+ - "Great job!"
- 50%+ - "Good effort!"
- Below 50% - "Keep practicing!"
