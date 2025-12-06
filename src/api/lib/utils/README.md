# Utils

Shared utility functions for the API.

## Structure

```
utils/
├── format.ts   # Formatting utilities
├── index.ts    # Barrel exports
└── README.md
```

## Functions

### `formatBytes(bytes: number): string`

Converts bytes to human-readable format.

```typescript
formatBytes(1048576);  // "1.00 MB"
formatBytes(1073741824);  // "1.00 GB"
```

### `formatDuration(seconds: number): string`

Converts seconds to human-readable duration.

```typescript
formatDuration(3661);  // "1h 1m 1s"
formatDuration(86400);  // "1d 0s"
```

### `formatDateTime(date: Date): string`

Formats date to full human-readable string.

```typescript
formatDateTime(new Date());  // "Tuesday, December 2, 2025 at 07:45:54 AM GMT+1"
```

## Usage

```typescript
import { formatBytes, formatDuration, formatDateTime } from "../../lib/utils";
```
