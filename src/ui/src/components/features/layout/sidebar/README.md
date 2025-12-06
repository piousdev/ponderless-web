# Sidebar

Application sidebar component with navigation and user info.

## Usage

```tsx
import { Sidebar } from '@/components/features/layout/sidebar';

<Sidebar user={user} pathname={pathname} />
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| user | User \| null | Yes | - | Current authenticated user |
| sections | NavSection[] | No | Default nav | Navigation sections |
| pathname | string | No | "/" | Current path for active state |
| onCollapsedChange | (collapsed: boolean) => void | No | - | Collapse callback |

## Sub-components

- `Nav` - Navigation menu with sections
- `User` - User info and dropdown menu

## Default Navigation

The sidebar includes these default sections:

**Main:**
- Home (/)
- Practice (/practice)
- Progress (/progress)
- Achievements (/achievements)

**Account:**
- Settings (/settings)

## Custom Navigation

```tsx
const customSections: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
      { label: "Analytics", href: "/analytics", icon: "BarChart" },
    ],
  },
  {
    title: "Admin",
    items: [
      { label: "Users", href: "/admin/users", icon: "Users" },
    ],
  },
];

<Sidebar user={user} sections={customSections} pathname={pathname} />
```

## Related

- [Header](../header/README.md) - App header component
- [Layout Feature](../README.md) - Layout components overview
