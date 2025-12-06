# Exercise Progress

Progress tracking components for exercise sessions.

## Overview

Visual progress indicators showing session advancement through exercises.

## Usage

```tsx
import { SessionProgressBar } from '@/components/features/exercise';

<SessionProgressBar
  current={3}
  total={10}
  showMarkers
  showTimer
  timeElapsed={125}
/>
```

## Components

### SessionProgressBar

Visual progress bar with optional markers and timer.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| current | number | Yes | Current exercise (0-based) |
| total | number | Yes | Total exercises |
| showMarkers | boolean | No | Show position markers |
| showCount | boolean | No | Show "X of Y" text |
| showTimer | boolean | No | Show elapsed time |
| timeElapsed | number | No | Seconds elapsed |
| className | string | No | Additional styles |

## Features

### Progress Bar

- Animated width transition
- Color gradient based on progress
- Accessible with ARIA attributes

### Markers

Individual markers showing:
- Completed exercises (filled)
- Current exercise (highlighted)
- Remaining exercises (outlined)

### Timer Display

- MM:SS format
- Updates in real-time when connected to timer
- Clock icon indicator

## Accessibility

- `role="progressbar"` with proper ARIA attributes
- `aria-valuenow`, `aria-valuemin`, `aria-valuemax`
- `aria-label` describing current progress
- Markers have individual `aria-label` descriptions
