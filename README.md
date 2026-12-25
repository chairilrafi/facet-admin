# Facet Admin

Domain-neutral admin dashboard template crafted with the **Crystal** design system (`CrystalMark`, `FacetLattice`, calm hairline elevation, and instant light/dark mode).

Built to run **100% locally with mock data** — no backend server, database, or environment variables required.

## Features

- **Crystal Design System** — 3-layer CSS tokens (`primitive → semantic → component`) in `src/styles/tokens.css` with automatic Light / Dark / System theming.
- **Offline-Ready Mock Store** — Synchronous in-memory mock adapter (`src/mock/`) with pre-seeded demo session so the dashboard loads immediately on first visit.
- **Domain-Neutral Navigation** — Clean sidebar groups and synced breadcrumbs (`src/layout/nav.tsx`): Overview, Management, Commerce & Billing, Content & Design, UI & Forms Showcase, and System.
- **UI & Forms Showcase** — Interactive component gallery (`/showcase/components`), complete form patterns (`/showcase/forms`), and filterable tables & charts (`/showcase/data`).
- **Lightweight Custom SVG Charts** — Zero heavy chart library overhead (`LineChart`, `BarChart`, `DonutChart`, `Sparkline`, `BarMeter`, `OccupancyHeatmap`, `ResourceTimeline`).
- **Multi-Role Ready** — Includes `owner`, `superadmin`, and `staff` layouts plus full auth flow screens (Login, Register, Forgot/Reset Password, Onboarding).

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + TypeScript + Vite 6 |
| Routing & Data | TanStack Router, TanStack Query, TanStack Table |
| Styling | Tailwind CSS v4 + CSS custom properties |
| Fonts | Inter, Plus Jakarta Sans, JetBrains Mono (`@fontsource`) |
| Linting & Format | Biome |
| Package Manager | pnpm |

## Quick Start

```bash
git clone https://github.com/chairilrafi/facet-admin.git
cd facet-admin
pnpm install
pnpm dev
```

Open **`http://localhost:3000`** — you will land straight in the Dashboard with a pre-seeded demo session.

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Vite dev server on port `3000` |
| `pnpm typecheck` | Run TypeScript type check (`tsc -p tsconfig.app.json --noEmit`) |
| `pnpm lint` | Run Biome lint & format checks on `src/` |
| `pnpm lint:fix` | Auto-fix Biome lint & format issues |
| `pnpm preview` | Preview production bundle locally |

## Routes Overview

### Overview & Analytics
- `/overview` — Main dashboard overview with KPIs and charts
- `/analytics` — Performance metrics (`7D` / `30D` / `90D`), acquisition channels, and heatmap
- `/calendar` — Interactive schedule & timeline view

### Management
- `/sites` — Workspaces (list, grid, detail, create/edit forms)
- `/resources` — Items & catalog management
- `/bookings` — Orders & transaction detail views
- `/instructors` — Customers directory
- `/facilities` — Categories

### Commerce & Billing
- `/payment` — Invoices & payment verification
- `/packages` — Plans & packages
- `/promos` — Discounts & promotions

### Content & Design
- `/content` — Site Builder (Theme & Hero, Gallery, FAQ, SEO, Policies)
- `/domains` — Custom domains

### UI & Forms Showcase
- `/showcase/forms` — Inputs, selects, custom dropdowns, segmented controls, date picker, media upload, operating hours editor
- `/showcase/components` — Crystal color tokens, buttons, badges, toasts, banners, tabs, view states, dialog, side panel
- `/showcase/data` — Searchable/filterable/paginated table + SVG chart suite

### System & Auth
- `/users` — Team & roles
- `/audit` — Audit log
- `/settings` — Workspace & appearance settings
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding` — Full authentication & onboarding flow

## Project Structure

```text
facet-admin/
├── index.html
├── vite.config.ts
├── src/
│   ├── app/          # Route pages & router.tsx
│   ├── features/     # Domain modules & feature helpers
│   ├── layout/       # AppLayout, Topbar, AuthLayout, nav.tsx
│   ├── lib/          # Mock API client, auth context, theme provider
│   ├── mock/         # Local mock adapter, handlers, seed data
│   ├── shared/       # Reusable UI primitives & SVG chart suite
│   └── styles/       # tokens.css & globals.css
└── package.json
```

## Customization

- **Brand & Colors** — Edit `--facet-100` to `--facet-900` and semantic tokens inside `src/styles/tokens.css`.
- **Sidebar & Breadcrumbs** — Update the single source of truth in `src/layout/nav.tsx`.
- **Dummy Data** — Modify seed records inside `src/mock/data.ts` and `src/mock/handlers.ts`.
- **Connecting a Real API** — Replace `mockAdapter` in `src/lib/api.ts` with your HTTP client and backend base URL.

## License

MIT
