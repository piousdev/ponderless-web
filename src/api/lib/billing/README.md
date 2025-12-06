# Billing Module

Subscription lifecycle management with state machine, audit logging, and grace period handling.

## Features

- Subscription state machine with validated transitions
- Billing audit logging for compliance
- Grace period handling for failed payments
- Usage tracking (exercises, repetitions)

## Files

| File | Purpose |
|------|---------|
| `index.ts` | Barrel exports for all billing utilities |
| `state-machine.ts` | Subscription state transitions and validation |
| `audit.ts` | Billing event audit logging |
| `grace-period.ts` | Failed payment grace period management |

## State Machine

### Subscription States

```
trialing -> active -> canceled -> expired
              |          ^
              v          |
          past_due ------+
              |
              v
           paused -> active (resumed)
```

### Valid Transitions

| From State | To States |
|------------|-----------|
| `trialing` | `active`, `canceled`, `expired` |
| `active` | `past_due`, `paused`, `canceled` |
| `past_due` | `active`, `canceled`, `expired` |
| `paused` | `active`, `canceled`, `expired` |
| `canceled` | `expired` |
| `expired` | (terminal state) |

### Usage

```typescript
import {
  validateTransition,
  isActiveSubscription,
  mapCreemStatus
} from "@/api/lib/billing";

// Validate a state transition
validateTransition("active", "canceled"); // OK
validateTransition("expired", "active");  // Throws InvalidTransition error

// Check if subscription grants access
const hasAccess = isActiveSubscription("active");    // true
const hasAccess = isActiveSubscription("trialing");  // true
const hasAccess = isActiveSubscription("canceled");  // false

// Map Creem status to internal status
const status = mapCreemStatus("unpaid"); // "past_due"
```

## Audit Logging

Records billing events for compliance and debugging.

### Logged Events

- `subscription.created` - New subscription created
- `subscription.updated` - Subscription status changed
- `subscription.canceled` - Subscription canceled
- `payment.succeeded` - Payment processed successfully
- `payment.failed` - Payment failed
- `invoice.created` - Invoice generated
- `grace_period.started` - Grace period began
- `grace_period.ended` - Grace period expired

### Usage

```typescript
import { logBillingAudit } from "@/api/lib/billing";

await logBillingAudit({
  eventType: "subscription.created",
  userId: "user_123",
  subscriptionId: "sub_456",
  details: {
    planId: "plan_789",
    status: "active",
  },
});
```

## Grace Period

Handles failed payments with configurable grace period before cancellation.

### Configuration

Set via environment variable:
- `CREEM_GRACE_PERIOD_DAYS` - Days before cancellation (default: 7)

### Functions

```typescript
import {
  startGracePeriod,
  endGracePeriod,
  processExpiredGracePeriods
} from "@/api/lib/billing";

// Start grace period after payment failure
await startGracePeriod(subscriptionId);

// End grace period (payment recovered)
await endGracePeriod(subscriptionId);

// Cron job: Process expired grace periods
await processExpiredGracePeriods();
```

### Grace Period Flow

```
Payment Failed
     |
     v
[past_due] + grace_period_ends_at set
     |
     +-- Payment recovered --> [active] (grace period cleared)
     |
     +-- Grace period expires --> [canceled]
```

## Database Tables

| Table | Purpose |
|-------|---------|
| `subscription` | Subscription records with status and dates |
| `subscription_usage` | Daily usage tracking (exercises, repetitions) |
| `billing_audit_log` | Audit trail for billing events |
| `invoice` | Invoice records |
| `payment_event` | Webhook event tracking (idempotency) |

## Related Modules

- [`/lib/creem/`](../creem/README.md) - Creem payment provider integration
- [`/lib/errors/billing.ts`](../errors/billing.ts) - Billing error codes
- [`/lib/validations/billing.ts`](../validations/billing.ts) - Zod schemas
- [`/middleware/billing.ts`](../../middleware/billing.ts) - Subscription middleware
