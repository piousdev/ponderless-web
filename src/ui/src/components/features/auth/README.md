# Auth Feature

Authentication components for login, registration, and account management.

## Components

### AuthCard

Centered card wrapper for auth pages.

```tsx
import { AuthCard } from '@/components/features/auth';

<AuthCard title="Sign In" description="Enter your credentials">
  <LoginForm />
</AuthCard>
```

[View Card Documentation](./card/README.md)

## Architecture

```
auth/
├── card/                  # Auth card wrapper
│   ├── card.tsx
│   ├── card.test.tsx
│   ├── card.types.ts
│   ├── index.ts
│   └── README.md
├── login-form/            # (Future) Login form
├── hooks/                 # Auth-related hooks
├── services/              # Auth API services
├── index.ts
└── README.md
```

## Usage in Astro Pages

```astro
---
// src/pages/login.astro
import BaseLayout from '@/layouts/base-layout.astro';
import { AuthCard } from '@/components/features/auth';
import { LoginForm } from '@/components/features/auth/login-form';

// Redirect if already authenticated
const { user } = Astro.locals;
if (user) {
  return Astro.redirect('/');
}
---

<BaseLayout title="Sign In">
  <AuthCard
    client:load
    title="Sign In"
    description="Enter your email and password"
  >
    <LoginForm client:load />
  </AuthCard>
</BaseLayout>
```

## Related

- [Layout Feature](../layout/README.md) - Layout components
- [Onboarding Feature](../onboarding/README.md) - Onboarding flow
- [Auth Client](../../../lib/auth/README.md) - Auth client library
