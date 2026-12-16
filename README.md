# Rehabit

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
[![CI](https://github.com/arturooreaf/rehabit-app/actions/workflows/ci.yml/badge.svg)](https://github.com/arturooreaf/rehabit-app/actions/workflows/ci.yml)
![Status](https://img.shields.io/badge/status-in_progress-orange?style=flat-square)

**Rehabit is the online schedule for a physiotherapy clinic**: physios see their day at a glance, manage their patients and keep track of each treatment.

This repository is the web client. The backend is [rehabit-api](https://github.com/arturooreaf/rehabit-api), a REST API built with Node.js, Express and PostgreSQL.

---

## Status

Version **0.2.0**, working towards the first usable release (MVP).

| Area                        | State          |
| --------------------------- | -------------- |
| Sign in and registration    | ✅ Done        |
| Protected routes and layout | ✅ Done        |
| Daily schedule              | 🟡 Demo data   |
| Revocable sessions          | 🔄 In progress |
| Patients                    | 🔄 In progress |
| Create and cancel bookings  | ⏳ Planned     |
| Responsive layout           | ⏳ Planned     |

## Features

- **Sign in and registration** against the real API, with loading, validation and error states.
- **Protected routes**: private pages redirect to `/login` when there is no session.
- **App layout** with a sidebar and log out.
- **Daily schedule** of appointments, with loading and empty states.
- **Accessible animations** that respect the system "reduce motion" setting.

## Tech stack

| Technology                  | Purpose                                            |
| --------------------------- | -------------------------------------------------- |
| **React 19 + TypeScript**   | UI with static typing (strict mode)                |
| **Vite 8 + React Compiler** | Dev server, build and automatic memoization        |
| **react-router-dom 7**      | Routing and protected pages                        |
| **Zustand**                 | Client state (session, schedule)                   |
| **zod**                     | Validation of API responses and environment config |
| **Tailwind CSS 4**          | Styling with utility classes                       |
| **shadcn/ui**               | Accessible components built on Radix UI            |
| **ESLint + Prettier**       | Linting and formatting                             |

## Architecture

The code is organized **by feature**, and dependencies point one way only: `app/ → features/ → shared/`.

```
SchedulePage.tsx  →  schedule.store.ts  →  schedule.service.ts  →  rehabit-api
   (renders)           (state)              (fetch + zod)
```

```
src/
├── app/                   router and app layout
├── features/
│   ├── auth/              sign in, registration, route guard
│   └── schedule/          daily schedule
└── shared/
    ├── components/ui/     shadcn/ui components
    ├── config/env.ts      the only file that reads env vars, validated with zod
    ├── hooks/
    ├── layouts/           page frames (AuthLayout)
    └── lib/
```

- Components never call `fetch`; services never use React.
- Everything that comes from outside (API responses, env vars) is validated with zod before it is used.

More detail in [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Security decisions

- **Token storage:** the access token lives only in memory. On every page load the session is restored from the api's `httpOnly` refresh cookie, tabs tell each other about login and logout without ever sending the token, and login, logout and refresh run one at a time across tabs. Recorded in [ADR 0002](docs/adr/0002-token-en-memoria.md), which replaces [ADR 0001](docs/adr/0001-jwt-en-localstorage.md).
- **No secrets in `VITE_*` variables**: anything with that prefix ends up in the browser.
- **Demo data only**: the UI never shows real patient data.

## Getting started

**Requirements:** Node.js 24 and [rehabit-api](https://github.com/arturooreaf/rehabit-api) running on `http://localhost:3000`.

```bash
git clone https://github.com/arturooreaf/rehabit-app.git
cd rehabit-app
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### Environment variables

| Variable       | Example                 | Description             |
| -------------- | ----------------------- | ----------------------- |
| `VITE_API_URL` | `http://localhost:3000` | Base URL of rehabit-api |

## Scripts

| Command                 | What it does                                         |
| ----------------------- | ---------------------------------------------------- |
| `npm run dev`           | Dev server on port 5173                              |
| `npm run build`         | Typecheck and production build in `dist/`            |
| `npm run preview`       | Serve the production build locally                   |
| `npm run lint`          | ESLint                                               |
| `npm run format`        | Prettier                                             |
| `npm run typecheck`     | TypeScript                                           |
| `npm test`              | Vitest                                               |
| `npm run test:coverage` | Vitest with a coverage report and minimum thresholds |
| `npm run verify`        | Format check, lint, typecheck and tests              |

## Documentation

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): layers, folder rules and conventions.
- [`docs/adr/`](docs/adr/): architecture decision records.
- [`AGENTS.md`](AGENTS.md): engineering rules for contributors.
