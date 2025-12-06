# RegisterForm

New user registration form component.

## Usage

```tsx
import { RegisterForm } from "@/components/features/auth/register-form";

function RegisterPage() {
  return (
    <RegisterForm
      onSuccess={(data) => console.log("Registered:", data.user)}
      onError={(err) => console.error("Registration failed:", err)}
      redirectTo="/onboarding"
      showLoginLink
    />
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onSuccess` | `(response: AuthResponse) => void` | - | Callback when registration succeeds |
| `onError` | `(error: Error) => void` | - | Callback when registration fails |
| `redirectTo` | `string` | `"/"` | Redirect URL after successful registration |
| `showLoginLink` | `boolean` | `true` | Show login link |

## Features

- Name, email, password validation with Zod
- Password strength requirements:
  - Minimum 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
- Password confirmation matching
- Loading state during registration
- Error display
- Link to login page
