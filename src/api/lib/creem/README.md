# Creem Module

Payment provider integration using the [Creem](https://creem.io/) SDK for subscription billing.

## Features

- Singleton SDK client with lazy initialization
- Webhook signature verification (HMAC-SHA256)
- Replay attack prevention with timestamp validation
- Optional IP allowlist for webhook security
- Exponential backoff retry logic

## Files

| File | Purpose |
|------|---------|
| `index.ts` | Barrel exports for all Creem utilities |
| `client.ts` | Creem SDK singleton and API key getter |
| `config.ts` | Environment-based configuration |
| `webhook.ts` | Webhook verification and retry utilities |

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `CREEM_API_KEY` | Creem API key for authentication | Yes |
| `CREEM_WEBHOOK_SECRET` | Secret for webhook signature verification | Yes |
| `CREEM_WEBHOOK_IPS` | Comma-separated list of allowed webhook IPs | No |
| `CREEM_API_URL` | API base URL (defaults to production) | No |

## Usage

### SDK Client

```typescript
import { getCreemClient, getCreemApiKey } from "@/api/lib/creem";

const creem = getCreemClient();

// Create checkout session
const checkout = await creem.createCheckoutSession({
  xApiKey: getCreemApiKey(),
  checkoutSessionCreateParams: {
    productId: "prod_xxx",
    successUrl: "https://app.example.com/success",
    cancelUrl: "https://app.example.com/cancel",
    metadata: {
      userId: "user_123",
      planId: "plan_456",
    },
  },
});

// Get customer portal URL
const portal = await creem.generateCustomerLinks({
  xApiKey: getCreemApiKey(),
  createCustomerPortalLinkRequestEntity: {
    customerId: "cus_xxx",
  },
});
```

### Webhook Verification

```typescript
import {
  verifyWebhookSignature,
  validateWebhookTimestamp,
  validateWebhookIp,
} from "@/api/lib/creem";

// In webhook handler
const rawBody = await c.req.text();
const signature = c.req.header("creem-signature") || "";

// Verify signature (HMAC-SHA256)
if (!verifyWebhookSignature(rawBody, signature)) {
  throw new Error("Invalid signature");
}

// Validate timestamp (prevents replay attacks)
const event = JSON.parse(rawBody);
if (!validateWebhookTimestamp(event.created_at)) {
  throw new Error("Event too old");
}

// Optional: Validate IP
const clientIp = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "";
if (!validateWebhookIp(clientIp)) {
  throw new Error("IP not allowed");
}
```

### Retry Logic

```typescript
import { shouldRetryWebhook, calculateRetryDelay } from "@/api/lib/creem";

// In error handler
if (shouldRetryWebhook(retryCount)) {
  const delay = calculateRetryDelay(retryCount);
  // Schedule retry after delay
  // Returns 500 to trigger Creem's retry mechanism
}
```

## Configuration Defaults

| Setting | Default Value |
|---------|---------------|
| API Base URL | `https://api.creem.io/v1` |
| Grace Period | 7 days |
| Max Webhook Retries | 5 |
| Timestamp Tolerance | 300 seconds (5 minutes) |

## Webhook Event Types

Supported webhook events handled by the webhook route:

| Event | Description |
|-------|-------------|
| `checkout.completed` | Checkout session completed, create subscription |
| `subscription.active` | Subscription activated |
| `subscription.paid` | Subscription payment succeeded |
| `subscription.canceled` | Subscription canceled |
| `subscription.expired` | Subscription expired (terminal) |
| `subscription.paused` | Subscription paused |
| `subscription.resumed` | Subscription resumed from pause |
| `dispute.created` | Payment dispute opened |

## Security

### Signature Verification

Uses timing-safe comparison to prevent timing attacks:

```
HMAC-SHA256(payload, CREEM_WEBHOOK_SECRET) == creem-signature header
```

### Replay Attack Prevention

Events older than 5 minutes are rejected based on `created_at` timestamp.

### IP Allowlist (Optional)

If `CREEM_WEBHOOK_IPS` is set, only requests from those IPs are accepted.

## Related Modules

- [`/lib/billing/`](../billing/README.md) - Subscription state machine and audit logging
- [`/routes/webhooks/creem.ts`](../../routes/webhooks/creem.ts) - Webhook handler
- [`/lib/validations/billing.ts`](../validations/billing.ts) - Webhook payload schemas
