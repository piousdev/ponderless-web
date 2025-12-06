# ResetPasswordForm

Password reset form component for setting a new password after receiving a reset link.

## Usage

```tsx
import { ResetPasswordForm } from "@/components/features/auth/reset-password-form";

function ResetPasswordPage({ searchParams }: { searchParams: { token: string } }) {
  return (
    <ResetPasswordForm
      token={searchParams.token}
      onSuccess={() => console.log("Password reset")}
      onError={(err) => console.error("Failed:", err)}
      redirectTo="/login"
    />
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `token` | `string` | **required** | Reset token from email link |
| `onSuccess` | `() => void` | - | Callback when password is reset |
| `onError` | `(error: Error) => void` | - | Callback when reset fails |
| `redirectTo` | `string` | `"/login"` | Redirect URL after successful reset |

## Features

- Password strength requirements:
  - Minimum 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
- Password confirmation matching
- Loading state during reset
- Success message with auto-redirect
- Error display
- Link back to login page
