# LoginForm

Email/password authentication form component.

## Usage

```tsx
import { LoginForm } from "@/components/features/auth/login-form";

function LoginPage() {
  return (
    <LoginForm
      onSuccess={(data) => console.log("Logged in:", data.user)}
      onError={(err) => console.error("Login failed:", err)}
      redirectTo="/dashboard"
      showRememberMe
      showForgotPassword
      showRegisterLink
    />
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onSuccess` | `(response: AuthResponse) => void` | - | Callback when login succeeds |
| `onError` | `(error: Error) => void` | - | Callback when login fails |
| `redirectTo` | `string` | `"/"` | Redirect URL after successful login |
| `showRememberMe` | `boolean` | `true` | Show remember me checkbox |
| `showForgotPassword` | `boolean` | `true` | Show forgot password link |
| `showRegisterLink` | `boolean` | `true` | Show register link |

## Features

- Email/password validation with Zod
- Loading state during authentication
- Error display
- Remember me option
- Links to forgot password and registration
