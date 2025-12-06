# Onboarding Shell

Container component for multi-step onboarding flows.

## Usage

```tsx
import { Shell } from '@/components/features/onboarding/shell';
import type { OnboardingStep } from '@/components/features/onboarding/shell';

const steps: OnboardingStep[] = [
  { id: 'welcome', title: 'Welcome', description: 'Get started with Ponderless' },
  { id: 'profile', title: 'Profile', description: 'Tell us about yourself' },
  { id: 'preferences', title: 'Preferences', description: 'Customize your experience' },
];

function Onboarding() {
  const [currentStep, setCurrentStep] = useState(0);

  return (
    <Shell
      steps={steps}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      allowNavigation
    >
      {currentStep === 0 && <WelcomeStep />}
      {currentStep === 1 && <ProfileStep />}
      {currentStep === 2 && <PreferencesStep />}
    </Shell>
  );
}
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| steps | OnboardingStep[] | Yes | - | Array of step definitions |
| currentStep | number | Yes | - | Current step index (0-based) |
| children | ReactNode | Yes | - | Content for current step |
| title | string | No | - | Override step title |
| description | string | No | - | Override step description |
| onStepChange | (step: number) => void | No | - | Step navigation callback |
| allowNavigation | boolean | No | false | Allow clicking on steps |

## OnboardingStep Type

```typescript
interface OnboardingStep {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
}
```

## Components

### StepIndicator

Visual progress indicator showing all steps.

```tsx
import { StepIndicator } from './components/step-indicator';

<StepIndicator
  steps={steps}
  currentStep={1}
  onStepClick={(step) => setCurrentStep(step)}
  clickable
/>
```

## Related

- [Auth Feature](../auth/README.md) - Authentication components
- [Layout Feature](../layout/README.md) - App layout components
