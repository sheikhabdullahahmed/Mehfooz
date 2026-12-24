# Mehfooz

Monorepo (npm workspaces):

- `frontend/` — Next.js (App Router, TypeScript, Tailwind) → http://localhost:3000
- `backend/` — Express + TypeScript API → http://localhost:4000

## Setup

```bash
npm install
npm run dev            # frontend + backend together
npm run dev:frontend   # only frontend
npm run dev:backend    # only backend
npm run build
```

Env files: `backend/.env` and `frontend/.env.local` (see `.env.example` in each).
# Mehfooz
