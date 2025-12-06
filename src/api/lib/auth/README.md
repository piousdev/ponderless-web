# Auth Module

Authentication module using [Better Auth](https://better-auth.com/) with Drizzle ORM adapter.

## Features

- Email/password authentication with email verification
- Google OAuth social login
- Session management with cookie caching
- Type-safe middleware for Hono

## Files

| File | Purpose |
|------|---------|
| `index.ts` | Better Auth configuration and instance |
| `client.ts` | Auth client for frontend usage |
| `middleware.ts` | Hono middleware and route handlers |

## Usage

### Server-side (Hono routes)

```typescript
import { auth } from "@/api/lib/auth";
import { sessionMiddleware, requireAuth, authHandler } from "@/api/lib/auth/middleware";

// Mount auth routes
app.on(["POST", "GET"], "/api/auth/*", authHandler);

// Optional: Add session to all routes
app.use("*", sessionMiddleware);

// Protect specific routes
app.get("/api/protected", requireAuth, (c) => {
  const user = c.get("user");
  return c.json({ user });
});
```

### Client-side (React/Astro)

```typescript
import { authClient } from "@/api/lib/auth/client";

// Sign up
await authClient.signUp.email({
  email: "user@example.com",
  password: "password123",
  name: "User Name",
});

// Sign in with email
await authClient.signIn.email({
  email: "user@example.com",
  password: "password123",
});

// Sign in with Google
await authClient.signIn.social({ provider: "google" });

// Get session
const session = await authClient.getSession();

// Sign out
await authClient.signOut();
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `BETTER_AUTH_SECRET` | Secret for signing tokens | Yes |
| `BETTER_AUTH_URL` | Base URL for auth endpoints | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | For Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | For Google OAuth |
| `RESEND_API_KEY` | Resend API key for emails | Yes (prod) |
| `FROM_EMAIL` | Sender email address | No |
| `FRONTEND_URL` | Frontend URL for CORS | Yes |

## Database Schema

Uses existing Drizzle schema tables:

- `user` - User accounts
- `session` - Active sessions
- `account` - OAuth provider accounts & passwords
- `verification` - Email verification tokens

## API Endpoints

Better Auth exposes these endpoints at `/api/auth/*`:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/sign-up/email` | POST | Register with email/password |
| `/api/auth/sign-in/email` | POST | Login with email/password |
| `/api/auth/sign-in/social` | POST | Initiate OAuth flow |
| `/api/auth/callback/:provider` | GET | OAuth callback |
| `/api/auth/session` | GET | Get current session |
| `/api/auth/sign-out` | POST | End session |
| `/api/auth/verify-email` | POST | Verify email token |
| `/api/auth/forgot-password` | POST | Request password reset |
| `/api/auth/reset-password` | POST | Reset password with token |
