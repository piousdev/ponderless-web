# Questions & Concerns

This document logs questions, concerns, and implementation details that are deferred for later.

---

## Deferred Implementations

### 1. Assessment Flow - Start Assessment Action

**Date:** 2024-12-04

**Location:** `src/components/features/onboarding/steps/assessment-step/assessment-step.tsx`

**Issue:** The "Start assessment" button calls `onStartAssessment` which currently only logs to console. The UI freezes at "Starting..." because there's no actual navigation or assessment flow implemented.

**Current behavior:**
```typescript
const handleStartAssessment = useCallback(() => {
	// In a real implementation, this would navigate to the assessment page
	console.log("Starting assessment...");
}, []);
```

**Questions to resolve:**
- Where should the assessment live? (separate route, inline in onboarding, modal?)
- What does the assessment consist of? (questions, exercises, timed tasks?)
- How should results be stored and used for personalization?

**Temporary workaround:** Users can use "Skip for now" to complete onboarding without assessment.

---

## To Implement

### 1. Causal Analysis - Branching/Fishbone Diagram Support

**Date:** 2024-12-04

Branching/Fishbone diagram would require a new exercise type with different UI architecture to support multiple parallel causal chains. This is a separate feature, not a fix.

---

## Open Questions

_Add new questions here as they arise._

---

## Resolved

### Admin Access to Onboarding Flow

**Date Resolved:** 2024-12-04

**Solution:** Implemented admin preview mode with query parameter `?preview=true`

**How it works:**
- Admins can access `/onboarding?preview=true` to view the full onboarding flow
- A yellow banner at the top indicates "Admin Preview Mode — Changes will not be saved"
- No data is persisted to the server in preview mode
- At the end of the flow, it loops back to the start instead of completing
- "Exit Preview" link returns to dashboard

**Files changed:**
- `src/pages/onboarding.astro` - Added preview mode check
- `src/components/features/onboarding/flow/flow.tsx` - Skip API calls in preview, show banner
- `src/components/features/onboarding/flow/flow.types.ts` - Added previewMode prop
- `src/components/features/onboarding/flow/onboarding-page-content.tsx` - Pass previewMode
- `src/components/features/onboarding/shell/shell.tsx` - Added className prop for padding
