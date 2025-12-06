# Layout Feature

Layout components for the application shell.

## Components

### Sidebar

Full-featured sidebar with navigation and user info.

```tsx
import { Sidebar } from '@/components/features/layout';

<Sidebar user={user} pathname={pathname} />
```

[View Sidebar Documentation](./sidebar/README.md)

### Header

Application header with title and user menu.

```tsx
import { Header } from '@/components/features/layout';

<Header user={user} title="Dashboard" />
```

[View Header Documentation](./header/README.md)

## Architecture

```
layout/
├── sidebar/
│   ├── components/
│   │   ├── nav/           # Navigation menu
│   │   └── user/          # User info dropdown
│   ├── sidebar.tsx
│   ├── sidebar.test.tsx
│   ├── sidebar.types.ts
│   ├── index.ts
│   └── README.md
├── header/
│   ├── components/
│   │   └── user-menu/     # User dropdown menu
│   ├── header.tsx
│   ├── header.test.tsx
│   ├── header.types.ts
│   ├── index.ts
│   └── README.md
├── index.ts
└── README.md
```

## Usage with Astro Layout

```astro
---
// src/layouts/app-layout.astro
import { Sidebar, Header } from '@/components/features/layout';

const { user } = Astro.locals;
const pathname = Astro.url.pathname;
---

<Sidebar client:load user={user} pathname={pathname} />
<Header client:load user={user} title="Dashboard" />
```

## Related

- [Auth Feature](../auth/README.md) - Authentication components
- [Onboarding Feature](../onboarding/README.md) - Onboarding flow
