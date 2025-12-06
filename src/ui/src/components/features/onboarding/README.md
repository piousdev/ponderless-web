# Onboarding Feature

Components for the progressive user onboarding flow.

## Overview

The onboarding flow guides new users through a 4-section, 7-question setup process:

| Section | Questions | Interaction |
|---------|-----------|-------------|
| **1. Welcome** | Greeting | Click "Let's get started" |
| **2. Goals** | Module & outcome selection | Multi-select, then Continue |
| **3. Preferences** | Daily time, Difficulty, Learning style, Learning pace | Click-and-go (auto-advance) |
| **4. Assessment** | Baseline assessment (optional) | Start or Skip |

All steps are skippable via "Skip for now", allowing users to complete onboarding at their own pace.

### Click-and-Go Pattern

Preference questions use a click-and-go pattern:
- User clicks an option
- Selection is saved and flow auto-advances to next question
- No "Continue" button needed
- Only "Back" and "Skip for now" buttons shown

## When Onboarding is Displayed

| Trigger | Behavior |
|---------|----------|
| After registration | `RegisterForm` redirects to `/onboarding` |
| Accessing `/dashboard` | Redirects to `/onboarding` if not completed |
| Accessing `/onboarding` | Redirects to `/dashboard` if already completed |

The onboarding is a **gate** that new users must pass through before accessing the main app.

## Admin Preview Mode

Admins can preview the onboarding flow at any time without affecting their data:

```
/onboarding?preview=true
```

**Features:**
- Yellow banner: "Admin Preview Mode — Changes will not be saved"
- No data is persisted to the server
- At the end, loops back to start instead of completing
- "Exit Preview" link returns to dashboard
- Only works for users with `role: "admin"`

## Components

### OnboardingFlow

Main controller component that manages the multi-step wizard.

```tsx
import { OnboardingFlow } from '@/components/features/onboarding';

<OnboardingFlow
  user={user}
  existingData={savedData}
  modules={availableModules}
  onComplete={() => router.push('/dashboard')}
  initialPosition={{ sectionIndex: 0, questionIndex: 0 }}
  previewMode={false}
/>
```

### OnboardingPageContent

React island wrapper for the onboarding page that handles data fetching.

```tsx
import { OnboardingPageContent } from '@/components/features/onboarding';

<OnboardingPageContent client:load user={user} previewMode={false} />
```

### Shell

Multi-step container with progress indicator.

```tsx
import { Shell } from '@/components/features/onboarding';

<Shell
  sections={sections}
  position={{ sectionIndex: 0, questionIndex: 0 }}
>
  <QuestionContent />
</Shell>
```

[View Shell Documentation](./shell/README.md)

### Steps

Individual step components:

- **WelcomeStep** - Greeting, value propositions, and call to action
- **GoalsStep** - Module selection and outcome goal checkboxes
- **Preference Questions** (in `preferences-step/questions/`):
  - `DailyTimeQuestion` - Time commitment (2/5/10/15/30 min)
  - `DifficultyQuestion` - Preferred difficulty level
  - `LearningStyleQuestion` - Learning style preference
  - `LearningPaceQuestion` - Learning pace preference
- **AssessmentStep** - Optional baseline assessment invitation

## Architecture

```
onboarding/
├── shell/                    # Onboarding shell wrapper
│   ├── shell.tsx
│   ├── shell.test.tsx
│   ├── shell.types.ts
│   ├── index.ts
│   └── README.md
├── steps/                    # Individual step components
│   ├── welcome-step/
│   ├── goals-step/
│   ├── preferences-step/
│   │   ├── preferences-step.tsx
│   │   └── questions/        # Click-and-go question components
│   │       ├── daily-time-question.tsx
│   │       ├── difficulty-question.tsx
│   │       ├── learning-style-question.tsx
│   │       ├── learning-pace-question.tsx
│   │       └── index.ts
│   ├── assessment-step/
│   ├── step.types.ts         # Shared step types
│   └── index.ts
├── flow/                     # Flow controller
│   ├── flow.tsx              # Main flow logic + preview banner
│   ├── flow.test.tsx
│   ├── flow.types.ts
│   ├── onboarding-page-content.tsx
│   └── index.ts
├── index.ts
└── README.md
```

## Usage

### Astro Page

```astro
---
// src/pages/onboarding.astro
import BaseLayout from '@/layouts/base-layout.astro';
import { OnboardingPageContent } from '@/components/features/onboarding';

export const prerender = false;

const { user } = Astro.locals;

if (!user) {
  return Astro.redirect('/login');
}

// Check for admin preview mode
const url = new URL(Astro.request.url);
const isPreviewMode = url.searchParams.get('preview') === 'true';
const isAdmin = user.role === 'admin';
const canPreview = isAdmin && isPreviewMode;

// Redirect if already complete (unless admin preview)
if (user.profile?.onboardingCompletedAt && !canPreview) {
  return Astro.redirect('/dashboard');
}
---

<BaseLayout title="Get Started">
  <OnboardingPageContent client:load user={user} previewMode={canPreview} />
</BaseLayout>
```

### Hooks

```tsx
import { useOnboarding, useUpdateOnboarding, useCompleteOnboarding } from '@/hooks';

// Get onboarding status
const { data, isLoading } = useOnboarding();

// Update onboarding step data
const updateMutation = useUpdateOnboarding();
await updateMutation.mutateAsync({ step: 1, data: { goals: ['module-1'] } });

// Complete onboarding
const completeMutation = useCompleteOnboarding();
await completeMutation.mutateAsync();
```

## Data Model

The onboarding collects the following data (all optional):

```typescript
interface OnboardingData {
  goals?: string[];              // Selected module IDs
  outcomeGoals?: OutcomeGoal[];  // Why user is training
  availableTime?: number;        // Minutes per day (2/5/10/15/30)
  difficulty?: Difficulty;       // Preferred difficulty
  learningStyle?: LearningStyle; // How user learns best
  learningPace?: LearningPace;   // Preferred pace
  assessmentSkipped?: boolean;   // User skipped assessment
  assessmentCompletedAt?: string; // When assessment was done
}
```

## Related

- [Dashboard OnboardingChecklist](../dashboard/widgets/onboarding-checklist/) - Dashboard widget showing progress
- [Auth Feature](../auth/README.md) - Login/registration
- [Questions & Concerns](/Questions_Concerns.md) - Deferred implementations and open questions
