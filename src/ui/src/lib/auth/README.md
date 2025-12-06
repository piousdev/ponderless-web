# Auth Client

Better Auth React client for client-side authentication in React islands.

## Architecture

Authentication in Ponderless uses two complementary approaches:

1. **Server-side** (Astro middleware) - For protected routes and SSR
2. **Client-side** (this module) - For auth mutations in React islands

## Server-Side Auth

Use `Astro.locals` populated by middleware:

```astro
---
// In an Astro page
const { user, session } = Astro.locals;

if (!user) {
  return Astro.redirect('/login');
}
---

<h1>Welcome, {user.name}!</h1>
```

## Client-Side Auth

Use this module in React components:

### useSession Hook

```tsx
import { useSession } from '@/lib/auth';

function Profile() {
  const { data: session, isPending, error } = useSession();

  if (isPending) return <Spinner />;
  if (error) return <div>Error: {error.message}</div>;
  if (!session) return <div>Not logged in</div>;

  return <div>Hello, {session.user.name}</div>;
}
```

### Sign In

```tsx
import { signIn } from '@/lib/auth';

// Email/password
await signIn.email({
  email: 'user@example.com',
  password: 'password123',
});

// Social provider
await signIn.social({
  provider: 'google',
  callbackURL: '/dashboard',
});
```

### Sign Up

```tsx
import { signUp } from '@/lib/auth';

await signUp.email({
  email: 'user@example.com',
  password: 'password123',
  name: 'John Doe',
});
```

### Sign Out

```tsx
import { signOut } from '@/lib/auth';

await signOut();
```

### Password Reset

```tsx
import { forgetPassword, resetPassword } from '@/lib/auth';

// Request reset email
await forgetPassword({ email: 'user@example.com' });

// Reset with token
await resetPassword({
  token: 'reset-token',
  newPassword: 'newpassword123',
});
```

### Two-Factor Auth

```tsx
import { twoFactor } from '@/lib/auth';

// Enable 2FA
await twoFactor.enable();

// Verify OTP
await twoFactor.verifyOtp({ code: '123456' });
```

## Best Practices

1. **Server-first**: Use middleware for route protection
2. **Props over fetch**: Pass user data from page to islands as props
3. **Client for mutations**: Only use this client for login/logout/etc.

```astro
---
// Page gets auth from middleware
const { user } = Astro.locals;
---

<!-- Pass to island as prop - no refetch needed -->
<UserMenu client:load user={user} />
```

```tsx
// Island receives user as prop, uses client for mutations
function UserMenu({ user }: { user: User | null }) {
  if (!user) {
    return <button onClick={() => signIn.social({ provider: 'google' })}>Sign In</button>;
  }

  return (
    <div>
      <span>{user.name}</span>
      <button onClick={() => signOut()}>Sign Out</button>
    </div>
  );
}
```

## Related

- [API Client](../api/README.md) - General API requests
- [Middleware](../../middleware.ts) - Server-side auth
