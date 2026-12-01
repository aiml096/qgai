# To-Do — full-stack, cloud-synced

A production-grade rebuild of the original single-file to-do prototype
(`todo/index.html`). Same design — dark mode, priorities, due dates, tags,
multiple lists, drag-to-reorder — now backed by a real database with user
accounts, so your tasks sync across devices.

## Stack

| Concern    | Choice                                                    |
| ---------- | --------------------------------------------------------- |
| Framework  | Next.js 15 (App Router, TypeScript, React 19)             |
| Database   | Postgres via [Drizzle ORM](https://orm.drizzle.team)      |
| Auth       | Email + password, bcrypt hashes, JWT session cookie (jose)|
| Validation | Zod                                                       |
| Tests      | Vitest + Testing Library                                  |
| CI         | GitHub Actions (lint · typecheck · test · build)          |
| Hosting    | Vercel                                                    |

## Project layout

```
src/
  app/            # routes: /login, /register, /app (protected), / (redirect)
  components/     # Board (interactive client UI), AuthForm
  lib/
    db/           # Drizzle schema + lazy client
    auth/         # password hashing, JWT sessions, current-user helper
    actions/      # server actions: auth, lists, todos
    data.ts       # read model (getBoard)
    dates.ts      # pure, tested date helpers
  middleware.ts   # route protection
  tests/          # Vitest suites
todo/             # original prototype, kept for reference
```

## Getting started (local)

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Provision Postgres.** Either run one locally or create a free database on
   [Neon](https://neon.tech) / Vercel Postgres.

3. **Configure env.** Copy the example and fill it in:

   ```bash
   cp .env.example .env.local
   # set DATABASE_URL and generate AUTH_SECRET:
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Create the database tables**

   ```bash
   npm run db:push      # push the schema directly (fast, for dev)
   # or: npm run db:generate && npm run db:migrate  (versioned migrations)
   ```

5. **Run it**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000, register an account, and start adding tasks.

## Scripts

| Command               | What it does                               |
| --------------------- | ------------------------------------------ |
| `npm run dev`         | Start the dev server                       |
| `npm run build`       | Production build                           |
| `npm test`            | Run the test suite once                    |
| `npm run test:watch`  | Watch mode                                 |
| `npm run lint`        | ESLint                                     |
| `npm run typecheck`   | `tsc --noEmit`                             |
| `npm run db:push`     | Sync schema to the database                |
| `npm run db:generate` | Generate a SQL migration from schema       |
| `npm run db:migrate`  | Apply migrations                           |
| `npm run db:studio`   | Open Drizzle Studio                        |

## Deploying to Vercel

1. Push this repo to GitHub (already connected: `aiml096/qgai`).
2. In the Vercel project, set **Root Directory** to the repo root (the previous
   project pointed at `todo/` — update it to `.`).
3. Add environment variables **`DATABASE_URL`** and **`AUTH_SECRET`** for the
   Production (and Preview) environments.
4. Deploy. Run `npm run db:push` once against the production database (e.g. via
   `drizzle-kit push` locally with the production `DATABASE_URL`).

## Security notes

- Passwords are stored as bcrypt hashes, never plaintext.
- Sessions are signed JWTs in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in
  production).
- Every mutation re-verifies the session and checks that the target list/todo
  belongs to the requesting user before touching the database.
