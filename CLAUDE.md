# Mehfooz

## Project overview
Mehfooz helps a blood bank get a donor to the hospital: when donors don't answer, it keeps asking the next ones until someone comes. White-label product: many blood banks use the same code under their own name/logo/accent color. Users: donors, families requesting blood, blood bank staff (console).

## Build plan
- Full plan, architecture decisions and phase checklist: `docs/PLAN.md`. Read it before starting a phase and tick items off when done.
- No native mobile app: the responsive web app is installed on phones as a PWA (web push alerts, no background GPS).

## Structure
npm workspaces monorepo:

- `frontend/` — Next.js 16 (App Router, TypeScript, Tailwind CSS v4, ESLint), code in `frontend/src/app/`. Runs on http://localhost:3000.
  - Next.js 16 has breaking changes vs older versions — read `frontend/AGENTS.md` and the docs in root `node_modules/next/dist/docs/` (hoisted by workspaces) before writing Next.js code.
- `backend/` — Express 5 + TypeScript (ESM, `"type": "module"`, NodeNext resolution). Entry: `backend/src/index.ts`. Runs on http://localhost:4000.
  - Because of NodeNext, relative imports need the `.js` extension (e.g. `import x from "./routes/user.js"`).
  - All API routes live under `/api/*`. Health check: `GET /api/health`.

## Commands (run from repo root)
- `npm run dev` — frontend + backend together (concurrently)
- `npm run dev:frontend` / `npm run dev:backend` — only one
- `npm run build` — build both
- `npm run lint` — lint frontend
- Add a dependency to one workspace: `npm install <pkg> -w backend` (or `-w frontend`). Don't run `npm install` inside the subfolders.

## Environment variables
- ALL env vars live in `backend/.env` only. The frontend has NO env files — don't add any (no `NEXT_PUBLIC_*`).
- Backend vars: `PORT`, `FRONTEND_URL` (CORS origin), `DATABASE_URL` (Supabase Session pooler string), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, optional `DEFAULT_BANK_SLUG`.
- `SUPABASE_SECRET_KEY` must be the `sb_secret_...` key, not `sb_publishable_...`.
- Read env only through `backend/src/config/env.ts`, never `process.env` directly elsewhere.
- Whenever a new env var is added, also add it to `backend/.env.example`. Never commit real `.env` files.

## Backend layout
- `src/index.ts` — starts server, graceful shutdown
- `src/app.ts` — Express app, CORS, JSON, routes, error handlers
- `src/config/env.ts` — env config (DB/Supabase vars are lazy getters, so the server starts without them)
- `src/prisma/` — Prisma ORM (see below). Direct DB connection bypasses RLS: authorization must be checked in Express.
- `src/lib/supabase.ts` — `getSupabase()` → admin client with the secret key (backend only)
- `src/routes/` — one router per resource, mounted under `/api/*` in `app.ts`
- `src/middleware/error.ts` — 404 + error handler

## Prisma 8 (backend)
- Prisma **8** — very different from Prisma 5–7 (no `schema.prisma`/`prisma generate`/`@prisma/client`). Reference: `backend/prisma-8.md`, and `npx prisma <cmd> --help`. Don't use Prisma 7 APIs or flags.
- Schema ("contract"): `backend/src/prisma/contract.prisma` (`+postgres15` capability for Supabase compatibility). Generated `contract.json` + `contract.d.ts` are committed.
- Client: `backend/src/prisma/db.ts` → `getDb()` (lazy), `pingDb()`, `closeDb()`. Query: `getDb().orm.public.User.where({ email }).first()`.
- CLI config: `backend/prisma.config.ts` (reads `DATABASE_URL` from `backend/.env`).
- Scripts (run in backend, or `npm run <x> -w backend` from root): `db:emit` (after every contract change), `db:update` (quick dev sync, no migration file; prefer migrations), `db:plan` + `db:migrate` (migration files, for production), `db:status`, `db:studio` (browser UI, port 5555).
- Models: BloodBank (white-label client), AlertRule, Hospital, Donor, Staff, BloodRequest, DonorAlert, Donation. Tables are snake_case via `@@map`; columns camelCase. Enums are text enums (`@@type("pg/text@1")`); enum defaults are written bare: `@default(sent)`.
- Workflow for a schema change: edit contract → `npm run db:emit -w backend` → `npm run db:plan -w backend -- --name <slug>` → `npm run db:migrate -w backend`. Commit `backend/migrations/`. First migration `init` is applied to Supabase.
- Docs for this exact version ship in `node_modules/@prisma/orm-postgres/skills/prisma-8/` (SKILL.md + references/). Read them before Prisma work. Never reset/drop the database.

## Portals and login (`docs/SCREENS.md` = every screen, who uses it, real or mock)
- Super admin (`PlatformAdmin`, `/admin`, API `/api/admin`), blood bank admin and staff (`Staff.role`, `/dashboard` `/map` `/donors` `/team` `/settings`, API `/api/console`). One `/login` for all; the backend replies which portal. New staff pages must be added to the matcher in `frontend/src/proxy.ts`. Donor/family: `/join` (demo accounts only, no SMS/OTP: tap → `POST /api/app/demo-login`, which accepts only the fake `0399` numbers in `DEMO_LOGINS` (`backend/src/services/demo.ts`, donors in `backend/src/data/demoDonors.ts`, created by `npm run demo:logins -w backend`); cookie `app_session` 30 days, session holds the phone; `requireAppUser` → `res.locals.app = {phone, bank}`, donor via `findDonor(bank.id, phone)`). `DEMO_MODE` (always on locally, online only with `DEMO_MODE=true`): fake donors answer alerts by themselves. Rate limits use `clientAddress(req)`, never `req.ip`. The app's bank = `DEFAULT_BANK_SLUG` or the oldest active bank. `/profile` is in the proxy matcher and goes to `/join` without the cookie.
- Passwords live in Supabase Auth (`backend/src/lib/authUsers.ts`). Our own sessions: random token in an httpOnly cookie, hash in `sessions`, 12 hours. Every request re-checks staff and bank status.
- Console queries must filter by `res.locals.staff.bloodBankId`, never by an id from the request. Every Prisma model needs `@@rls` (no policies), so Supabase's public API returns nothing.
- Buttons that wait for the server: `<Button loading={busy} loadingText="Saving">` (spinner from `components/Spinner.tsx`, disables the button, no double submit). Don't hand-roll `disabled={busy}` / `busy ? ... : ...`. Password inputs get the show/hide eye automatically from `Field` / `IconField`.
- User-facing errors: throw `HttpError`; anything else becomes a 500. Non-GET requests must be JSON (CSRF).
- New staff get a one-time `/set-password#token` link to copy; no email is sent.
- First super admin, or their password reset: `npm run admin:create -w backend`.
- Demo logins shown on `/login` (`frontend/src/config/demo.ts`): `npm run demo:logins -w backend` creates them or resets their password. Anyone can use them, so they hold no real data.
- `npm test -w backend`: permission tests on a local PGlite and a fake Supabase Auth. Add a case for every new console route.
- Frontend: `src/proxy.ts` only redirects when the cookie is missing; the backend enforces. `/api/*` is rewritten in `next.config.ts` to :4000 in `next dev` and to the live Railway backend in any `next build`, also a local one (`BACKEND_URL` there): don't run test journeys against a local `next start`, they would write to the live database. Data via `useApi` / `api` in `src/lib/api.ts`. Portal components in `src/components/portal/`.

## Requests engine (backend)
- `src/services/engine.ts`: rounds (closest eligible donors, 5 → 10 → 15 km, sizes and waits from `alert_rules`), accept / drop / arrived / donated / cancel under a row lock, 3 second tick started in `index.ts`. Every status change goes through it.
- Family and donor API: `src/routes/appRequests.ts`. Staff API: `src/routes/consoleRequests.ts`. Families get a donor's first name only, never the phone or full name.
- `npm run seed -w backend`: fake donors (phones `+92399...`), hospitals, past requests; safe to rerun; `-- --remove` deletes only the fake data; refuses in production. In `DEMO_MODE` `src/services/demo.ts` makes fake donors answer after ~9 s (45 s when someone just signed in as one of the asked fake donors), unless someone is signed in as that donor.
- 90 days between donations (`donors.ts`) is an assumption each blood bank must confirm.

## Architecture
- Supabase = Postgres database (+ auth). The frontend never talks to Supabase directly; everything goes through the Express backend.

## Frontend UI (design handoff: `~/Downloads/mehfooz-ui.zip`)
- The design is NOT in the repo. To build a screen, extract `~/Downloads/mehfooz-ui.zip` into the scratchpad (not the repo) and read `DESIGN.md` (tokens, product + safety rules), `screenshots/*.png` and the HTML in `screens/` (exact sizes/colors in inline styles). Don't copy the design files into the repo. Match screenshots closely, no redesign, no component-library look.
- Web + App screens are ONE responsive site: phone layout below `md` (768px) = App screens (390px), `md`+ = Web screens (1440px).
- Done, all on real data: every screen of the design. Not in the design, ours: logins, `/requests/new`, add donor, loading and error states.
- Routes (route groups in `frontend/src/app/`): `(site)` `/` = SiteHome landing. `(app)` `/home`, `/request`, `/request/search`, `/request/track`, `/alerts`, `/check`, `/profile`. `(console)` `/dashboard`, `/map`, `/donors`, `/team`, `/settings`. `/requests/new` = staff enters a request for a family. `/map?request=id` and `/donors?request=id` pick a request. A phone has one running request at a time, so the family routes need no id.
- Landing and console have no phone design: their phone layout is ours.
- White-label: `frontend/src/config/client.ts` (name, logo, accent, urgency labels). Bank phone, hospitals and alert rules come from the database. Accent is exposed as CSS vars in `layout.tsx` (`--accent`, `--accent-dark`, `--on-accent` picked by contrast). Never hard-code "Mehfooz" or `#DB2417` in components; use `bg-accent`, `text-on-accent`.
- Tokens: `frontend/src/app/globals.css` (`@theme`): ground, ground-phone, ink, muted, accent, blush, success, line, tile, chip, outline, track, map, panel (dark buttons), on-ink* (text on black), ring-1..4 (radar), success-soft / warn-soft (tags), accent-bright, accent-glow; radius `card-lg` 40px / `card` 28px; utilities `numeral` (big numbers), `glow`, `animate-bob`, `animate-ping-soft`.
- No mock data in the frontend; don't add any. API types and helpers: `src/lib/app.ts` (family, donor), `src/lib/console.ts` (staff), `src/lib/blood.ts`. Pages poll with SWR.
- Distances are straight-line km from the donor's area centre and minutes are an estimate (`backend/src/lib/distance.ts`): the UI must say "about". Never type a distance by hand.
- Shared components in `frontend/src/components/`: PageShell (WebHeader + AppHeader + BottomNav; `tone`, `backdrop`), ConsoleShell/ConsoleTitle, CallLink (every phone call button: dials on phones, shows the number with a copy button on computers; never a bare `tel:` link), RequestFields (shared by the family and staff forms), CancelRequest, Loading, RealMap (real Karachi map: MapLibre + OpenFreeMap tiles, no key; rings, donor pins, moving donor on a straight dotted line; position is by time, there is no GPS), Cell (3D blood cell), Segments, BackLink, Header, BottomNav, Card/IconCircle, Button/buttonClasses, BloodGroupPicker, icons.
- Font: Geist, local file `frontend/src/app/fonts/Geist.woff2` via `next/font/local`.
- Gotchas: base CSS must stay inside `@layer base`, otherwise it overrides Tailwind utilities. Line-height is `normal` (as in the design): use `text-[Npx]`, not `text-sm/lg/xl` (those add a line-height).
- Next keeps previous routes mounted but hidden (`cacheComponents` + `<Activity>`), so client state survives navigation: reset it on purpose (Check resets on Done, Search is keyed by `request.id`), clear timers in effect cleanup, use `useId` for SVG ids.
- Safety: the call script and outcome buttons on `/donors` only show for donors on the call list (`toCall`), never for other blood groups.
- Verify visually: `next start`, then headless Chrome screenshots at 1440x900 and 390x844 (scale 2) compared with the zip's `screenshots/`.

## Conventions
- TypeScript everywhere, strict mode.
