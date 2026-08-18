# Rabbit Hole

A private visual curiosity tracker. Rabbit Hole is not a notes app or a wiki —
it's an interactive map of your mind: every question you've chased, every
concept it led to, and the exact path you took getting there.

> I wonder why something happened. I open Rabbit Hole. Three hours later
> I've travelled through twenty ideas. Six months later, I can see exactly
> how one question carried me into another.

---

## 1. What Rabbit Hole is

Rabbit Hole is a single-owner, single-tenant application for mapping your own
curiosity over months and years. You start with a question ("Why did
Yugoslavia collapse?"), and as you research it, every new concept, person,
event, or source becomes a connected **node** on a living graph. A
**Rabbit Hole** is one exploration journey; nodes can belong to several
Rabbit Holes at once, so ideas cross-link naturally over time (e.g. `NATO`
might live in both "Fall of Yugoslavia" and "Cold War").

## 2. Features

- **Global Mind Graph** — the entire app opens directly into an interactive
  React Flow graph of everything you've ever been curious about.
- **Custom node & edge design** — nodes carry type, favourite, connection
  count, and unresolved-question indicators; edges carry relationship labels
  ("led to", "caused by", "contradicted by", ...).
- **Focus mode** — double-click a node to fade everything except its direct
  connections.
- **Quick node creation** — press `N` or use the command palette; create a
  node connected to an existing one directly from the graph.
- **Command palette** (`Cmd/Ctrl+K`) — search everything, jump to nodes,
  create Rabbit Holes, "take me somewhere," toggle labels/minimap, and more.
- **Node detail panel** — notes (Markdown), questions, sources, discoveries,
  tags, backlinks/connections, and the Rabbit Holes a node belongs to — all
  editable in place without leaving the graph.
- **Exploration Path / Journey view** — the chronological trail of how you
  discovered things within a Rabbit Hole.
- **Questions explorer** — a backlog of curiosity (unanswered / partial /
  answered / abandoned), not a task manager.
- **Discoveries** — mark "something I learned that changed how I understood
  this" and browse them globally.
- **Sources** — attach websites, articles, books, videos, etc. to any node;
  pasting a URL fetches title/description/favicon server-side (SSRF-safe).
- **Take me somewhere** — a weighted random-node explorer that favours
  forgotten, highly-connected, or question-heavy nodes over pure chance.
- **Timeline** — curiosity grouped by the month it was created.
- **Mind Statistics** — an introspective, non-corporate stats view.
- **Filters** — by Rabbit Hole, type, favourites, tags.
- **Export / Import** — full JSON backup and restore, with explicit
  confirmation before anything is overwritten.
- **Single-owner auth** — email/password with bcrypt, httpOnly JWT session
  cookies, and route-level middleware protection.

## 3. Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · MongoDB Atlas · Mongoose ·
Framer Motion · React Flow (xyflow) · Lucide React · Zod · cmdk

No separate backend, no Docker, no Redis — everything runs as a single
Next.js app deployable directly to Vercel.

## 4. Local installation

```bash
npm install
cp .env.example .env.local
# fill in .env.local — see sections 5–7 below
npm run hash-password     # generates OWNER_PASSWORD_HASH
npm run seed               # optional: loads a sample "Fall of Yugoslavia" Rabbit Hole
npm run dev
```

Visit `http://localhost:3000` — you'll be redirected to `/login`.

## 5. MongoDB Atlas setup

1. Create a free/shared cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user (Database Access) with a strong password.
3. Under Network Access, allow access from your deployment (for Vercel,
   allow `0.0.0.0/0` since Vercel's serverless IPs are not static, or use
   Atlas's Vercel integration for scoped access).
4. Copy the connection string from "Connect → Drivers" and set it as
   `MONGODB_URI`. Make sure it includes a database name, e.g.:
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/rabbithole?retryWrites=true&w=majority`

## 6. Environment variables

See `.env.example`. All four are required and validated on server start
(`lib/env.ts`) — the app will fail fast with a clear error if any are
missing or malformed.

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `OWNER_EMAIL` | The one account allowed to log in |
| `OWNER_PASSWORD_HASH` | bcrypt hash of your password (never store plaintext) |
| `SESSION_SECRET` | Random 32+ character string used to sign session JWTs |

## 7. Generating `OWNER_PASSWORD_HASH`

```bash
npm run hash-password
```

You'll be prompted for a password and given a bcrypt hash to paste into
`OWNER_PASSWORD_HASH`. For `SESSION_SECRET`, generate one with:

```bash
openssl rand -base64 32
```

## 8. Seeding development data

```bash
npm run seed
```

This wipes and repopulates the database with a realistic "Fall of
Yugoslavia" Rabbit Hole (Tito, Titoism, the Bosnian War, Srebrenica, NATO,
Kosovo, etc.) so you can see how the product behaves with real content.
**Do not run this against a production database you care about** — it
deletes all existing nodes, edges, Rabbit Holes, sources, and discoveries
first.

## 9. Running locally

```bash
npm run dev
```

## 10. Production build

```bash
npm run typecheck
npm run lint
npm run build
npm start
```

All three checks (typecheck, lint, build) pass cleanly on this codebase.

## 11. Vercel deployment

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import it in Vercel.
3. Add the four environment variables from section 6 in the Vercel project
   settings (Production, and Preview if you want preview deploys to work).
4. Deploy. No build settings need to change — Vercel auto-detects Next.js.
5. Run `npm run seed` locally against your Atlas cluster if you want sample
   data in production, or just start using the app from an empty graph (the
   onboarding empty state walks you through creating your first Rabbit
   Hole).

No Docker, no persistent filesystem, no WebSockets, no background workers,
and no Redis are required — this matches Vercel's serverless model exactly.

## 12. Security notes

- Passwords are hashed with bcrypt (cost factor 12) and never stored or
  logged in plaintext.
- Sessions are signed JWTs in httpOnly, `sameSite=lax` cookies, marked
  `secure` in production.
- `middleware.ts` protects every route (page and API) except `/login` and
  `/api/auth/login`.
- Login attempts are rate-limited per IP (best-effort in serverless — see
  `lib/auth/rateLimit.ts` for the tradeoffs).
- All mutation endpoints validate input with Zod before touching the
  database; nothing from the client is trusted as-is.
- Mongoose's parameterized queries prevent injection; user-supplied strings
  used in `$regex` search are escaped.
- URL metadata fetching (`lib/utils/safeFetch.ts`) resolves the hostname and
  rejects loopback, private (RFC1918), link-local, and cloud metadata
  addresses before fetching — this blocks SSRF via pasted source URLs, with
  a 5-second timeout and a response-size cap.
- Security headers (CSP, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy) are set globally in
  `next.config.mjs`.
- No secrets are ever sent to the client — `lib/env.ts` is a server-only
  module and all four env vars are read exclusively in server code.

This is a security-conscious single-owner app, not an audited
multi-tenant SaaS product. If you expose it publicly, keep your
`SESSION_SECRET` and database credentials private and rotate them if you
ever suspect compromise.

## 13. Backup / export process

Go to **Settings → Data**:

- **Export** downloads a complete JSON snapshot (all nodes, edges, Rabbit
  Holes, sources, discoveries, and your settings).
- **Restore from backup** lets you pick a previously exported file. Restoring
  requires an explicit confirmation step and, by default, replaces all
  current data — nothing is overwritten silently.

You can also fetch `/api/export` directly (while authenticated) for
scripted backups.

---

## What's intentionally not included

Per the original brief, a few "if it can be done cleanly" delight features
were left out rather than faked: Forgotten Corners, Serendipity pairing, and
automatic Curiosity Constellations. The data model (tags, `lastVisitedAt`,
connection graph) supports building all three later without migration.

**Graph layout**: only **freeform** positioning is implemented — you drag
nodes and their positions persist (debounced) to MongoDB. New nodes are
placed near their parent automatically. The **Settings → Graph behaviour →
Default layout** control currently stores your preference (`force` /
`hierarchical` / `radial` / `freeform`) but no force-directed, hierarchical,
or radial layout engine is wired up yet to act on it — implementing those
well (without ever fighting a user's manual placements, per the brief)
is a meaningful chunk of work in its own right and was left as a clearly
labeled follow-up rather than shipped half-working.
