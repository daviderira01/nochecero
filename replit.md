# NocheCero Workspace

## Overview

pnpm workspace monorepo with NocheCero — a real-time citizen security reporting platform.
Tagline: "Antes de que amanezca, tú ya sabes" / "Before dawn breaks, you already know"

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS + Wouter routing
- **UI**: shadcn/ui components, Space Grotesk font
- **Maps**: Leaflet.js + react-leaflet + OpenStreetMap/CartoDB Dark tiles
- **i18n**: i18next + react-i18next (Spanish default, English)
- **Charts**: Recharts
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- `artifacts/nochecero` — Main NocheCero web app (frontend, preview path: `/`)
- `artifacts/api-server` — Express REST API server (preview path: `/api`)

## Color Palette (Exact)

- Deep black: `#0A0A0A` — main background
- Blood red: `#CC0000` — alerts, primary actions
- Steel gray: `#1C1C1E` — cards, panels
- Smoke white: `#F5F5F5` — main text
- Warning yellow: `#FFB800` — warnings

## Pages

- `/` — Home/Landing with live stats and recent reports
- `/map` — Interactive Leaflet map with incident markers
- `/feed` — Chronological live feed of all reports
- `/report` — Submit incident report form (10 incident types)
- `/intel` — Citizen intelligence entries with credibility scores
- `/stats` — Statistics with Recharts bar/line charts
- `/profile/:id` — User profile with reputation, Puntos Vigía points, rank badge, and progress bar
- `/leaderboard` — Tabla de Vigías: top contributors ranked by Puntos Vigía, filterable by zone
- `/report/:id` — Report detail view with full metadata and real-time CommentsSection
- `/login` — Auth page (Firebase email + Google)
- `/admin` — Admin moderation panel (protected)
- `/privacy` — Privacy policy (ES/EN)
- `/terms` — Terms of service (ES/EN)

## Incident Types

homicide, massacre, explosive, drone_attack, armed_confrontation, kidnapping, extortion, infrastructure_attack, armed_strike, displacement

## Puntos Vigía System

Points awarded for community actions, stored atomically in Firestore:
- Submit a report: +10 pts
- Report verified by admin: +50 pts
- Comment confirmed: +5 pts

Rank thresholds (calculated by `calculateRank()` in `firestore.ts`):
- Observador: 0 pts
- Vigía: 100 pts
- Centinela: 500 pts
- Guardián: 1500 pts
- Elite Nocturno: 5000 pts

`RankBadge` component at `artifacts/nochecero/src/components/RankBadge.tsx` — renders rank icon/color inline.

## Verification Levels

verified_citizen (green), verified_journalist (blue), official_source (red), anonymous (gray)

## Auth (Mock)

Demo credentials: `demo@nochecero.com` / `nochecero`
Auth state stored in localStorage key `nochecero_user`

## i18n

- Default language: Spanish (es)
- Language stored in localStorage `nochecero_lang`
- Locales: `artifacts/nochecero/src/locales/es.json` and `en.json`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Firebase (Placeholder)

Firebase integration is ready for configuration. Add to `.env`:
- VITE_FIREBASE_API_KEY
- VITE_FIREBASE_AUTH_DOMAIN
- VITE_FIREBASE_PROJECT_ID
- VITE_FIREBASE_STORAGE_BUCKET
- VITE_FIREBASE_MESSAGING_SENDER_ID
- VITE_FIREBASE_APP_ID
