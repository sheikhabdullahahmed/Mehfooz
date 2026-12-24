# Mehfooz

## Project overview
<!-- TODO: Mehfooz kya hai, kis ke liye hai, main features — yahan likhein -->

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
- `backend/.env` — `PORT`, `FRONTEND_URL` (CORS origin)
- `frontend/.env.local` — `NEXT_PUBLIC_API_URL` (backend base URL)
- Whenever a new env var is added, also add it to that folder's `.env.example`. Never commit real `.env` files.

## Conventions
- TypeScript everywhere, strict mode.
- Frontend talks to the backend only via `NEXT_PUBLIC_API_URL`; don't hardcode URLs.
