# Email Module

Email sending service using [Resend](https://resend.com/).

## Features

- Transactional email sending via Resend API
- Development mode logging (when no API key)
- Pre-built templates for auth emails

## Files

| File | Purpose |
|------|---------|
| `index.ts` | Email service with Resend integration |

## Usage

```typescript
import { sendEmail, sendVerificationEmail, sendPasswordResetEmail } from "@/api/lib/email";

// Generic email
await sendEmail({
  to: "user@example.com",
  subject: "Hello",
  text: "Plain text body",
  html: "<p>HTML body</p>",
});

// Auth emails (used by Better Auth)
await sendVerificationEmail("user@example.com", "https://app.com/verify?token=xxx");
await sendPasswordResetEmail("user@example.com", "https://app.com/reset?token=xxx");
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `RESEND_API_KEY` | Resend API key | Yes (prod) |
| `FROM_EMAIL` | Sender email address | No (default: noreply@ponderless.app) |

## Development Mode

When `RESEND_API_KEY` is not set, emails are logged to console instead of being sent. This is useful for local development.

## Setup

1. Create a Resend account at https://resend.com
2. Add and verify your domain
3. Create an API key
4. Add `RESEND_API_KEY` to your `.env`
