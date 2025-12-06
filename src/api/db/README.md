# Database

PostgreSQL database layer using Drizzle ORM.

## Structure

```
db/
├── schema/           # Table definitions
│   ├── user.ts       # User table
│   ├── session.ts    # Session table
│   ├── ...           # Other tables
│   └── index.ts      # Barrel exports
├── drizzle/          # Drizzle Kit output
│   └── migrations/   # Generated migrations
├── index.ts          # Database client export
└── README.md
```

## Usage

```typescript
import { db, schema } from "../db";
import { eq } from "drizzle-orm";

// Query
const user = await db.select().from(schema.user).where(eq(schema.user.id, id)).get();

// Insert
await db.insert(schema.user).values({ id, name, email });
```

## Environment

Requires `DATABASE_URL` environment variable:

```env
DATABASE_URL=postgres://user:pass@host:5432/dbname
```

## Commands

```bash
bun run db:generate   # Generate migrations from schema
bun run db:migrate    # Apply migrations
bun run db:push       # Push schema directly (dev only)
bun run db:studio     # Open Drizzle Studio
```
