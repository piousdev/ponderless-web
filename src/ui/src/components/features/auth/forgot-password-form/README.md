# ForgotPasswordForm

Password reset request form component.

## Usage

```tsx
import { ForgotPasswordForm } from "@/components/features/auth/forgot-password-form";

function ForgotPasswordPage() {
  return (
    <ForgotPasswordForm
      onSuccess={() => console.log("Reset email sent")}
      onError={(err) => console.error("Failed:", err)}
      showLoginLink
    />
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onSuccess` | `() => void` | - | Callback when reset email is sent |
| `onError` | `(error: Error) => void` | - | Callback when request fails |
| `showLoginLink` | `boolean` | `true` | Show link back to login |

## Features

- Email validation with Zod
- Loading state during request
- Success message after email is sent
- Error display
- Link back to login page
