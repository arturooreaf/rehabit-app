# Engineering rules - rehabit-app

Frontend of Rehabit, the online schedule for a physiotherapy clinic. It talks to [rehabit-api](https://github.com/arturooreaf/rehabit-api). These are the rules any contributor, human or tool, follows in this repository.

Architecture in detail: [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md). Decisions: [`docs/adr/`](docs/adr/).

## Architecture

```
app/  →  features/  →  shared/          (dependencies go one way only)
ui/ (renders) → model/ (state) → api/ (service + zod) → shared/api/client.ts → backend
```

- `shared/` **never** imports from `features/` or `app/`
- A feature imports another one only through its `index.ts`
- ESLint (`no-restricted-imports`) enforces these import rules, and every import inside `src` uses the `@/` alias so it cannot slip past them
- Components do not `fetch`. Services do not use React. Stores do not render
- Anything from outside (API, environment) is `unknown` and is validated with **zod**
- Environment variables are read only in `src/shared/config/env.ts`. Never a loose `import.meta.env`

## Stack

React 19 · TypeScript 6 `strict` · Vite 8 + React Compiler · react-router-dom 7 · Zustand 5 · zod 4 · Tailwind 4 · shadcn/ui · i18next · sonner · Vitest · Testing Library · MSW · Playwright · ESLint + Prettier

## Non-Negotiable Requirements

- **The access token lives only in memory** (see [`docs/adr/0002-token-en-memoria.md`](docs/adr/0002-token-en-memoria.md)). Never write it to `localStorage` or `sessionStorage`, never send it to other tabs, never log it, never `dangerouslySetInnerHTML`, and every protected call goes through a single `fetch` that adds `Authorization: Bearer`. No session or patient data in browser storage
- **No `any`**
- **No visible text hard-coded in a `.tsx`.** Everything goes through i18n in `src/shared/i18n/locales/es/*.json`
- **Accessibility:** `button` for actions, `Link` for navigation, every input with its `label`, everything usable with the keyboard
- **No secrets in `VITE_*`**: anyone can read them in the browser

## Code Conventions

- Code in English (names, log messages, commits). The UI in Spanish, through i18n
- Variables and functions in `camelCase`; components in `PascalCase.tsx`; other files in `kebab-case.ts`
- Names say exactly what they do. No `data`, `temp`, `handleThing` or `process`
- Prefer `for...of` loops over chained `map`/`filter`/`reduce`. `map` is fine to render lists in JSX
- Global constants only if 2+ functions or the tests use them; otherwise they live inside the function
- Comments explain **why**, never **what**
- Imports with the `@/` alias
- File suffixes: `.service.ts`, `.schemas.ts`, `.store.ts`, `Page.tsx`, `-form.ts`, and `.test.ts` next to the file it tests

## Tests

- All new code with logic has a test
- Cases: the normal one, the edges (empty, `null`, the exact limit) and some weird ones (casing, special characters, two requests at once)
- Test names describe the scenario: `"an old search that resolves last does not overwrite the new one"`
- `.test.ts` files run in node; `.test.tsx` files render components in jsdom with Testing Library, querying by role and label as a user would
- Before every commit: `npm run verify`

## Commits and Branches

- Conventional Commits, one line, lowercase imperative: `feat(auth): add login form`, `fix(exercises): keep latest search`
- Small and atomic: usually one file and its test
- Short branches off `main`: `feat/login`, `fix/search-race`, merged through a PR

## Commands

```
npm run dev            # dev server (http://localhost:5173)
npm run build          # typecheck + production build in dist/
npm run preview        # serve dist/ locally
npm test               # Vitest once
npm run test:watch     # Vitest in watch mode
npm run test:coverage  # Vitest with coverage and minimum thresholds
npm run lint           # ESLint
npm run typecheck      # tsc -b
npm run format         # Prettier
npm run verify         # format:check + lint + typecheck + test
```
