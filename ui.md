# Phase 15: Frontend (Astro + React)

## Overview

Ponderless UI built with Astro 5, React 19 islands, Tailwind CSS 4, and shadcn/ui.

---

## Progress Checklist

### 15.1 Foundation

- [x] Astro 5 project setup with React integration
- [x] Tailwind CSS 4 configuration
- [x] shadcn/ui components installed
- [x] Base layout (`layouts/base-layout.astro`)
- [x] Global styles and fonts
- [x] Environment configuration (Astro envField schema)
- [x] API client (`lib/api/client.ts`) with types and tests
- [x] Auth client (`lib/auth/client.ts`) - better-auth/react
- [x] Session middleware (`middleware.ts`) with performance optimizations
- [x] Vite proxy for API requests in development

### 15.2 Layout Components

- [x] Header component (`features/layout/header/`)
  - [x] header.tsx with sidebar trigger and Tailwind v4 syntax
  - [x] header.types.ts
  - [x] header.test.tsx
  - [x] UserMenu sub-component with tests
  - [x] StreakIndicator sub-component with tests (flame icon, popover with details)
  - [x] NotificationBell sub-component with tests (bell icon, unread badge, dropdown)
- [x] Sidebar component (`features/layout/sidebar/`)
  - [x] sidebar.tsx using shadcn/ui sidebar blocks pattern
  - [x] sidebar.types.ts
  - [x] sidebar.test.tsx
  - [x] Nav sub-component with tests
  - [x] User sub-component with tests
  - [x] Tailwind v4 CSS variable syntax (`w-(--sidebar-width)`)
- [x] AppShell component (`features/layout/app-shell/`)
  - [x] app-shell.tsx - wraps Sidebar + Header with SidebarProvider
  - [x] app-shell.types.ts
  - [x] app-shell.test.tsx
- [x] App layout integration - uses AppShell with Header/Sidebar

### 15.3 Auth Pages

- [x] Login page (`pages/login.astro`)
- [x] Login form (`features/auth/login-form/`)
  - [x] Email/password login
  - [x] Google OAuth button
  - [x] Apple OAuth button
  - [x] Remember me checkbox
  - [x] Forgot password link
  - [x] Register link
  - [x] Tests
- [x] Register page (`pages/register.astro`)
- [x] Register form (`features/auth/register-form/`)
  - [x] Name, email, password fields
  - [x] Password validation (8+ chars, uppercase, lowercase, number)
  - [x] Google OAuth button
  - [x] Apple OAuth button
  - [x] GDPR/Terms checkbox
  - [x] Login link
  - [x] Tests
- [x] Forgot password page (`pages/forgot-password.astro`)
- [x] Forgot password form (`features/auth/forgot-password-form/`)
  - [x] Email input
  - [x] Success state
  - [x] Tests
- [x] Reset password page (`pages/reset-password.astro`)
- [x] Reset password form (`features/auth/reset-password-form/`)
  - [x] New password fields
  - [x] Token handling
  - [x] Tests
- [x] Auth card component (`features/auth/card/`)
- [x] Google OAuth - **working**
- [ ] Apple OAuth - **needs Apple Developer account configuration**
- [ ] Email verification page (`pages/verify-email.astro`)

### 15.4 Core App Pages

- [x] Dashboard page (`pages/dashboard.astro`)
  - [x] DashboardContent React island with QueryProvider + ErrorBoundary
  - [x] KPI grid (exercises, accuracy, time, streak)
  - [x] Activity chart (weekly area chart)
  - [x] Skill radar chart (6 modules)
  - [x] Daily assignment card with progress
  - [x] Module progress list
  - [x] Achievements panel
  - [x] Onboarding checklist widget
  - [x] Responsive grid (3→2→1 columns)
  - [x] Loading skeletons for all widgets
  - [x] Empty states when no data
- [x] Settings page (`pages/settings/`)
  - [x] Sidebar navigation layout with URL-addressable sections
  - [x] Profile section - avatar (Gravatar), display name, full name, email badge
  - [x] Security section - password change with strength indicator, 2FA with backup codes, active sessions
  - [x] Preferences section - theme switcher (light/dark/system), language selector, notification toggles
  - [x] Account section - data export, privacy settings, delete account with 2-step confirmation
  - [x] Tests for all components
- [ ] Terms of Service page (`pages/terms.astro`)
- [ ] Privacy Policy page (`pages/privacy.astro`)

### 15.5 Onboarding Flow

- [x] Onboarding page (`pages/onboarding.astro`)
  - [x] Authentication guard (redirects to login if not authenticated)
  - [x] Completion guard (redirects to dashboard if already completed)
  - [x] Admin preview mode support (`?preview=true`)
- [x] Onboarding shell component (`features/onboarding/shell/`)
  - [x] shell.tsx with TopProgressBar integration
  - [x] shell.types.ts (OnboardingSection, OnboardingPosition, etc.)
  - [x] shell.test.tsx
- [x] Onboarding flow controller (`features/onboarding/flow/`)
  - [x] flow.tsx - manages wizard state, navigation, data persistence
  - [x] flow.types.ts
  - [x] flow.test.tsx
  - [x] onboarding-page-content.tsx - React island wrapper
  - [x] Position clamping for invalid/out-of-bounds data
  - [x] Admin preview mode with yellow banner
- [x] Welcome step (`features/onboarding/steps/welcome-step/`)
  - [x] Greeting with user name
  - [x] Value propositions
  - [x] "Let's get started" CTA
- [x] Goals step (`features/onboarding/steps/goals-step/`)
  - [x] Module selection
  - [x] Outcome goal checkboxes
  - [x] Continue button (multi-select, then advance)
- [x] Preferences step (`features/onboarding/steps/preferences-step/`)
  - [x] Click-and-go pattern (auto-advance on selection)
  - [x] DailyTimeQuestion - full-width stacked buttons (2/5/10/15/30 min)
  - [x] DifficultyQuestion - difficulty level selection
  - [x] LearningStyleQuestion - learning style preference
  - [x] LearningPaceQuestion - pace preference
- [x] Assessment step (`features/onboarding/steps/assessment-step/`)
  - [x] Optional baseline assessment invitation
  - [x] "Start assessment" button (placeholder - see deferred items)
  - [x] "Skip for now" button
- [x] TopProgressBar component (`features/progress/`)
  - [x] top-progress-bar.tsx
  - [x] top-progress-bar.types.ts
  - [x] top-progress-bar.test.tsx

**Onboarding Structure:**

| Section | Questions | Interaction |
|---------|-----------|-------------|
| **1. Welcome** | Greeting | Click "Let's get started" |
| **2. Goals** | Module & outcome selection | Multi-select, then Continue |
| **3. Preferences** | Daily time, Difficulty, Learning style, Learning pace | Click-and-go (auto-advance) |
| **4. Assessment** | Baseline assessment (optional) | Start or Skip |

**Admin Preview Mode:**
- Access: `/onboarding?preview=true` (admin only)
- Yellow banner: "Admin Preview Mode — Changes will not be saved"
- No data persisted to server
- Loops back to start instead of completing
- "Exit Preview" link returns to dashboard

### 15.6 Learning Features

- [ ] Module list page (`pages/modules.astro` or `/practice`)
- [ ] Module detail page (`pages/modules/[id].astro`)
- [ ] Exercise page (`pages/exercise/[id].astro`)
- [ ] Progress page (`pages/progress.astro`)
- [ ] Achievements page (`pages/achievements.astro`)

### 15.7 Additional Features

- [x] Two-factor authentication setup UI (in Settings/Security)
- [x] Two-factor verification UI (in Settings/Security)
- [x] Notification preferences (in Settings/Preferences)
- [x] Account deletion flow (in Settings/Account)

### 15.8 Error Pages

- [ ] 404 page (`pages/404.astro`)
- [ ] 500 page (`pages/500.astro`)
- [ ] Auth error page (improve current `/api/auth/error`)

### 15.9 Polish

- [x] Loading states/skeletons for async content (dashboard widgets)
- [x] Error boundaries for React islands (`features/common/error-boundary/`)
- [x] GlobalLoadingBar component (global loading indicator for API fetches)
  - [x] Integrates with TanStack Query via `useIsFetching` hook
  - [x] Simulated progress (NProgress-style, left-to-right fill)
  - [x] Auto-shows/hides based on query fetching state
  - [x] Added `showLoadingBar` prop to QueryProvider
- [ ] Mobile responsiveness review
- [ ] Accessibility audit (WCAG 2.1 AA)
- [x] Dark mode toggle (theme switcher in Settings/Preferences)

---

## Architecture

### Directory Structure

```
src/ui/src/
├── components/
│   ├── ui/                    # shadcn/ui (DO NOT MODIFY)
│   └── features/              # Custom components (SOC pattern)
│       ├── auth/
│       ├── common/            # Shared components (ErrorBoundary)
│       ├── dashboard/         # Dashboard widgets and content
│       │   ├── content/       # DashboardContent React island
│       │   └── widgets/       # KPI, charts, cards, onboarding-checklist
│       ├── layout/            # Header, Sidebar, AppShell
│       ├── onboarding/        # Onboarding flow
│       │   ├── shell/         # Shell with progress bar
│       │   ├── flow/          # Flow controller + page content
│       │   └── steps/         # Step components
│       │       ├── welcome-step/
│       │       ├── goals-step/
│       │       ├── preferences-step/
│       │       │   └── questions/  # Click-and-go questions
│       │       └── assessment-step/
│       ├── progress/          # TopProgressBar, GlobalLoadingBar
│       └── settings/          # Settings pages
│           ├── layout/        # SettingsLayout with sidebar
│           ├── profile/       # ProfileForm, ProfileAvatar
│           ├── security/      # PasswordForm, TwoFactor, SessionsList
│           ├── preferences/   # ThemeSwitcher, LanguageSelector, NotificationSettings
│           └── account/       # ExportData, PrivacySettings, DeleteAccount
├── hooks/                     # Shared React hooks
│   ├── use-achievements.ts
│   ├── use-daily-assignment.ts
│   ├── use-mobile.ts
│   ├── use-module-progress.ts
│   ├── use-monthly-stats.ts
│   ├── use-notifications.ts
│   ├── use-onboarding.ts
│   ├── use-security-settings.ts
│   ├── use-sessions.ts
│   ├── use-stats-overview.ts
│   ├── use-streak.ts
│   ├── use-weekly-stats.ts
│   └── index.ts
├── layouts/
│   ├── base-layout.astro      # HTML shell, SEO, fonts
│   └── app-layout.astro       # Authenticated app shell (uses AppShell)
├── pages/                     # Astro pages (file-based routing)
│   ├── dashboard.astro
│   ├── forgot-password.astro
│   ├── index.astro
│   ├── login.astro
│   ├── onboarding.astro
│   ├── register.astro
│   ├── reset-password.astro
│   └── settings/
│       ├── account.astro
│       ├── index.astro
│       ├── preferences.astro
│       ├── profile.astro
│       └── security.astro
├── lib/
│   ├── api/                   # API client + response types
│   │   ├── client.ts
│   │   ├── client.types.ts
│   │   ├── types/             # API response types
│   │   └── index.ts
│   ├── auth/                  # Auth client (better-auth/react)
│   └── query/                 # TanStack Query setup
│       ├── client.ts          # SSR-safe QueryClient
│       ├── provider.tsx       # QueryProvider wrapper
│       └── index.ts
├── styles/
│   └── global.css             # Tailwind imports
└── middleware.ts              # Session management
```

### Component Pattern (SOC)

```
component-name/
├── components/                # Sub-components
├── component-name.tsx         # Main component
├── component-name.types.ts    # Types (readonly)
├── component-name.test.tsx    # Tests
├── index.ts                   # Barrel export
└── README.md                  # Documentation
```

### Testing

- 397 tests passing
- Tests colocated with components
- Using bun:test + @testing-library/react + @testing-library/user-event + happy-dom

---

## Commands

```bash
# Development (runs both API and UI)
bun dev

# UI only
cd src/ui && bun run dev

# Tests
cd src/ui && bun test

# Type check
bun run typecheck

# Lint
bun run lint
bun run lint:fix
```

---

## Known Issues

1. **Astro.request.headers warning** - Auth pages show warning about headers in prerendered pages. Need to add `export const prerender = false;` to auth pages.

2. ~~**App layout not integrated**~~ - Fixed. `app-layout.astro` now uses AppShell with Header/Sidebar.

3. **Index page is placeholder** - `pages/index.astro` is a basic placeholder. Dashboard is now at `/dashboard`.

4. ~~**Dashboard tests pending**~~ - Fixed. Dashboard components and hooks now have tests.

---

## Deferred Implementations

See `Questions_Concerns.md` for tracked items:

1. **Assessment Flow** - "Start assessment" button only logs to console. Assessment flow not yet implemented.

---

## Recent Changes

### Onboarding Flow (Dec 2024)

Implemented full progressive onboarding with:
- 4-section, 7-question wizard
- Click-and-go pattern for preference questions (auto-advance on selection)
- Admin preview mode for testing (`?preview=true`)
- Position clamping to handle invalid saved data
- TopProgressBar component for visual progress
- Full documentation in `src/components/features/onboarding/README.md`

### Tailwind CSS v4 Compatibility

The sidebar component was updated to use Tailwind v4 CSS variable syntax:

```diff
- w-[--sidebar-width]      # Tailwind v3 (square brackets)
+ w-(--sidebar-width)      # Tailwind v4 (parentheses)
```

This change was required because Tailwind v4 changed how CSS custom properties are referenced in utility classes.

### Test Fixes (Dec 2024)

Fixed layout component tests that were failing due to auth mocks:
- Added `AuthProvider` and `useAuth` to global test setup mock
- Updated app-shell, sidebar, and header tests with proper `useSession` mocks
- Components use `useSession()` hook internally, not props, so mocks must return user data

### Astro Island Layout Fix

Added CSS rule to prevent `<astro-island>` wrappers from breaking flex layouts:

```css
/* styles/global.css */
astro-island {
  display: contents !important;
}
```

---

## What Needs To Be Done

### High Priority (Core Functionality)

#### 15.6 Learning Features - **Not Started**
| Task | Route | Description |
|------|-------|-------------|
| Module list page | `/practice` | Browse available training modules |
| Module detail page | `/modules/[id]` | View module info, start exercises |
| Exercise page | `/exercise/[id]` | Interactive exercise UI |
| Progress page | `/progress` | Detailed progress tracking |
| Achievements page | `/achievements` | View earned/available achievements |

#### 15.3 Auth - Incomplete
| Task | Description |
|------|-------------|
| Apple OAuth | Needs Apple Developer account configuration |
| Email verification | `/verify-email` page for email confirmation flow |

### Medium Priority (Legal & Error Handling)

#### 15.4 Legal Pages
| Task | Route |
|------|-------|
| Terms of Service | `/terms` |
| Privacy Policy | `/privacy` |

#### 15.8 Error Pages
| Task | Route | Description |
|------|-------|-------------|
| 404 page | `404.astro` | Not found |
| 500 page | `500.astro` | Server error |
| Auth error | `/api/auth/error` | Improve error display |

### Low Priority (Polish)

#### 15.9 Quality Assurance
| Task | Description |
|------|-------------|
| Mobile responsiveness | Review all pages on mobile viewports |
| Accessibility audit | WCAG 2.1 AA compliance check |

### Deferred (Future)

| Task | Description | Notes |
|------|-------------|-------|
| Assessment Flow | Implement baseline assessment | Currently placeholder - see `Questions_Concerns.md` |

---

## Recommended Next Steps

1. **Start with Learning Features (15.6)** - This is the core of the application
   - Begin with module list page (`/practice`)
   - Then module detail and exercise pages

2. **Add Error Pages (15.8)** - Quick wins for better UX
   - 404 and 500 pages are straightforward

3. **Legal Pages (15.4)** - Required for production
   - Terms and Privacy pages needed before launch
