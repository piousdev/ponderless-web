# Auth Card

Centered card component for authentication pages.

## Usage

```tsx
import { Card } from '@/components/features/auth/card';

<Card title="Sign In" description="Enter your credentials">
  <LoginForm />
</Card>
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| title | string | Yes | - | Card title |
| description | string | No | - | Card description |
| children | ReactNode | Yes | - | Card content |
| footer | ReactNode | No | - | Footer content |
| showLogo | boolean | No | true | Show app logo |

## Examples

### Basic

```tsx
<Card title="Sign In">
  <LoginForm />
</Card>
```

### With Description and Footer

```tsx
<Card
  title="Sign In"
  description="Enter your email and password"
  footer={
    <p className="text-sm text-muted-foreground">
      Don't have an account? <a href="/register">Sign up</a>
    </p>
  }
>
  <LoginForm />
</Card>
```

### Without Logo

```tsx
<Card title="Verify Email" showLogo={false}>
  <p>Check your inbox for verification link.</p>
</Card>
```

## Related

- [Auth Feature](../README.md) - Auth components overview
- [Login Form](../login-form/README.md) - Login form component
