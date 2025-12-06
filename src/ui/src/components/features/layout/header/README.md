# Header

Application header component with navigation and user menu.

## Usage

```tsx
import { Header } from '@/components/features/layout/header';

<Header user={user} title="Dashboard" />
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| user | User \| null | Yes | - | Current authenticated user |
| title | string | No | - | Page title to display |
| showSidebarToggle | boolean | No | true | Show sidebar toggle button |

## Sub-components

- `UserMenu` - User dropdown menu with profile/settings/logout

## Examples

### With Title

```tsx
<Header user={user} title="Dashboard" />
```

### Without Sidebar Toggle

```tsx
<Header user={user} title="Login" showSidebarToggle={false} />
```

## Related

- [Sidebar](../sidebar/README.md) - App sidebar component
- [Layout Feature](../README.md) - Layout components overview
