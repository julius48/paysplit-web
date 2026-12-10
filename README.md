# PaySplit — Web App

PaySplit automatically splits an incoming salary into savings wallets and transfers to other people, based on rules the user sets. This repository is the **web UI**, built against the provided PaySplit API (OpenAPI at `/docs`).

- **Live URL:** _add after deploying_
- **Demo video:** _add link_
- **API:** `https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1`

## Run it locally

Requirements: Node 20+ and npm.

```bash
npm install
cp .env.example .env      # points at the hosted sandbox API by default
npm run dev               # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | oxlint |
| `npm test` | Unit tests (Vitest) |

`VITE_API_BASE_URL` is the only setting. It is a public URL, not a secret; the app holds no keys.

### Mock mode (no backend needed)

```bash
VITE_MOCK=1 npm run dev
```

The dev build then answers API calls from `src/mocks/handlers.ts`, using the sample data from the Figma file. Sign in with any email and password. Add `?empty` to any URL to see a brand-new account (KYC not started, no wallets or rules), and `?full` to switch back. Mock mode only works in `npm run dev`; production builds never include it.

### Deploy (Vercel, free tier)

Import the repo in Vercel, keep the Vite preset, and set `VITE_API_BASE_URL`. `vercel.json` adds the SPA fallback (so deep links like `/transactions/123` work on refresh) and basic security headers.

## What's in it

| Area | Screens |
| --- | --- |
| Auth | Landing page with the auth dialogs over it (as in the Figma): sign in (with "remember me"), 3-step sign-up (details → 6-digit email code in segmented boxes, with resend cooldown → password), forgot/reset password, sign out |
| KYC | Stepper that resumes at the first unfinished step: Profile basics (country + phone) → Identity (BVN/NIN for Nigeria; passport/driver's licence upload elsewhere) → Liveness (camera capture, with upload fallback if the camera is unavailable) |
| Onboarding | Welcome dialog after sign-up, "Complete Onboarding" banner, and the 4-step setup checklist (income → first wallet → first recipient → first split rule), opened from `/?setup=1` after KYC |
| Dashboard | Greeting, latest notification, salary balance (hideable) and account details with copy, split allocation, wallets total, next split run, cash-flow chart, salary partition gauge, recent activity with filters, stacked wallet cards |
| Split rules | Allocation summary with the striped progress bar and legend, rules table with All/Active/Paused filters and search, create/reconfigure dialog with a live over-allocation check, pause/resume, delete, **Run Now** with a preview, salary income setup |
| Destinations | Wallets (target progress, accent colour), beneficiaries (bank lookup shows the account name before saving), "Save" or "Save & create split rule", detail pages with linked rule, activity, move-to-salary-account (amount → confirm), pause/resume, delete |
| Transactions | All/Wallet/Beneficiary filter and search, pagination, mobile list layout, "Transaction Details" receipt dialog (also at `/transactions/:id`, prints to PDF), CSV statement export |
| Settings | Profile card with photo upload, account and wallets summary, personal details (names lock after KYC), salary income, notification preferences per channel (Push/SMS/Email), change password; notifications feed with All/Unread filter, mark-read and mark-all-read |

## Approach

### Structure

```text
src/
  lib/          framework-free helpers: api client, session, money, formatting, list normalising
  api/          response types + TanStack Query hooks, with every query key in one place
  components/   ui/ (Button, Field, Modal, States, Badge…) and layout/ (AppShell, Logo)
  features/     one folder per domain: auth, kyc, dashboard, rules, destinations, transactions, settings, notifications
```

Pages compose small presentational components and hooks; business rules live in plain functions (`features/rules/allocation.ts`, `lib/money.ts`), not in components.

### State

- **Server state** (almost everything) lives in **TanStack Query**. Mutations go through `useApiMutation`, which invalidates a declared set of keys (`MONEY_KEYS`), so after a rule, wallet or transfer changes, every balance on screen refetches. There is no hand-synced copy of server data.
- **URL state** holds filters and tabs (`/transactions?type=wallet&status=failed&page=2`), so views can be bookmarked and survive a refresh.
- **Form state** uses React Hook Form + Zod schemas, which give the same validation messages everywhere.
- **Session** is a small token store (`lib/session.ts`) with a React context on top.

### Every screen handles every state

`<QueryState>` renders exactly one of loading (skeletons), error (message + **Try again**, with a separate "connection problem" for offline), empty (explains what to do next), or content. The API client turns network failures, NestJS validation arrays and backend error codes into one `ApiError`. Queries retry only network/5xx errors, never 4xx.

### Money correctness

- Amounts stay in **integer kobo** end to end. User input is parsed to kobo with string arithmetic (`parseMoneyToKobo`), never `parseFloat * 100`. Display goes through `Intl.NumberFormat`.
- Percentage rules use the original salary as the base and **round down**, so the client estimate can never show more allocated than the salary.
- **Over-allocation is blocked as you type**: the rule form shows a live budget bar (other active rules + this rule vs. salary) and disables Review once the rule would exceed the salary. The server's `ALLOCATION_EXCEEDS_SALARY` and `DESTINATION_HAS_RULE` codes are still mapped onto the right field, because the backend is the source of truth.
- Destinations that already have a rule are disabled in the picker (one rule per destination).
- Money-moving actions (Run Now, Move to salary account) need an explicit review/confirm step and are disabled with an explanation until KYC is approved.

### Security

- The API returns a bearer token (no cookie), so the client has to hold it. It goes in **sessionStorage** by default and in localStorage only when "Remember me" is ticked. It is never logged and never put in a URL. Any 401 clears the token and the query cache, so no stale personal data stays in memory.
- The signup setup token and the reset token live only in router state / component memory.
- All user content (notification text, names, narrations) is rendered as React text, never with `dangerouslySetInnerHTML`.
- Account numbers are masked by default with a reveal toggle. KYC ID numbers are never shown back.
- No secrets in the bundle. `vercel.json` sets `nosniff`, `DENY` framing and a strict referrer policy.

### Accessibility (WCAG 2.2 AA)

- Skip link, landmarks, one `h1` per page, breadcrumbs with `aria-current`.
- Every input has a real `<label>`. Hints and errors are connected with `aria-describedby`, errors use `role="alert"`, and focus moves to the first invalid field on submit.
- Visible 2px focus ring (#0B74C4) on every control. Modals (Radix Dialog) trap and restore focus and close on Esc. Filter pills are a radio group with arrow-key support.
- Status is shown with colour **and** text. Icons are `aria-hidden` and icon-only buttons have labels. Progress bars and the donut expose their values.
- **Contrast (known trade-off):** the UI uses the Figma colours exactly, as requested. The primary blue `#33A7F5` with white text, and as text on white, is about 2.6:1. That is below even the 3:1 needed for large text and graphics, and fails WCAG AA for the 14–16px button and link labels (4.5:1). If AA is required, darkening `--color-brand` in `src/index.css` to about `#0B74C4` (4.8:1) fixes every button and link in one place. Focus rings already use that darker blue.
- **Navigation:** each route sets the document title, and on client-side navigation focus moves to `<main>`, so screen-reader and keyboard users start at the new page.
- **Focus not obscured (2.4.11):** `scroll-padding-top` keeps tabbed-to elements clear of the sticky header.
- **Target size (2.5.8):** icon buttons and checkboxes are at least 24×24px. Layouts are checked at 390px wide with no horizontal scroll.
- Respects `prefers-reduced-motion`.

### Performance

Route-level code splitting (the dashboard ships first; other pages load on demand), skeletons rather than spinners for page content, `keepPreviousData` so filtering doesn't flash empty, debounced search, and 24h caching for reference data (countries, banks, categories).

## Tool choices

| Tool | Why |
| --- | --- |
| **React 19 + TypeScript (strict)** | The most common choice for this kind of UI. Strict types catch wrong field names and kobo/naira mix-ups at compile time. |
| **Vite** | Instant dev server and a simple static build. The app is a fully authenticated dashboard with no SEO need, so a server framework (Next.js) would add hosting and complexity without benefit. |
| **TanStack Query** | Most of this app's state is server state. Query gives caching, deduped requests, retries, background refetch and declarative invalidation, which is what makes "every screen handles loading/error/empty" cheap and consistent. |
| **React Router 7** | Nested layouts for the authenticated shell and guards, URL-based filter state, and lazy routes for code splitting. |
| **React Hook Form + Zod** | Fast uncontrolled forms with schema validation. Zod's `superRefine` expresses rules like "fixed = valid kobo amount, percentage = 0.01–100". |
| **Tailwind CSS 4** | Design tokens from the Figma (`ink`, `line`, `brand`, success/danger) live in one `@theme` block. Utility classes keep spacing and type consistent with the design without a large CSS layer. |
| **Radix UI** (Dialog, Tabs, Switch) | Unstyled, well-tested accessible primitives: focus trapping, keyboard handling and ARIA are hard to get right by hand. |
| **lucide-react** | Tree-shaken icon set close to the Figma's line style. |
| **sonner** | Small, accessible toast notifications for mutation feedback. |
| **oxlint** | Fast linter that ships with the Vite template. |
| **Vercel** | Free hosting with preview deploys per branch. `vercel.json` handles SPA routing and headers. |

## Figma fidelity

Every screen is built from the Figma frames (file `3FqddCJT2VmHgVI8db1t09`), with the design's colours, type sizes, spacing, radii and icons. Icons and images are exported from Figma into `src/assets` (no runtime Figma URLs). Striped progress bars and dashed dividers are drawn in CSS so their widths and colours can follow live data.

Deliberate differences from the file:

- **Split Rules → "Run Now":** the brief asks for a manual run, which the design doesn't show, so there's a "Run Now" button next to "Add New Rule".
- **Settings:** each section shows Save/Cancel only once something has changed; the design has no save controls.
- **Wallet delete** sits in the Edit Wallet dialog; **beneficiary edit** (category, narration, active/paused) is a small dialog in the same style. The design shows neither.
- **"Contact support"** shows a message rather than inventing a support address.
- **Setup checklist:** the design's subtitle says "Complete 5 steps"; it counts a greyed-out "Link Account" card step, and the API has no card linking. The app has 4 steps and says so. The last button reads "Complete Setup & Launch Dashboard" (the design says "Lunch").
- **KYC:** the design's BVN code screen is left out because the API has no BVN OTP endpoint.
- **Sign-up** asks for "Email" rather than "Email or phone number", because the API signs up by email only. Forgot/set-password have no frames of their own, so they reuse the auth dialog style.
- **Analytics** is greyed out in the design and isn't built.
- **Landing page links** (About, Blog, Contact) and the app-store badges are shown as in the design but aren't links, because those pages and apps don't exist yet.

## Known gaps and trade-offs

- **Response shapes aren't in the OpenAPI contract** (only request bodies are). Types in `src/api/types.ts` follow the endpoint descriptions, and the UI reads fields defensively (`lib/pick.ts`, `lib/list.ts`): a missing field shows "—" rather than crashing or inventing a number. Where a figure can be calculated from data the app already loads, it is: the dashboard and rule summaries fall back to totals computed from wallets, active rules and the saved income (`features/dashboard/useDerivedSummary.ts`). The rule builder's over-allocation check always has a salary baseline (`features/rules/useSalaryBaseline.ts`), so a renamed field can't quietly turn the check off. Once responses are documented, these helpers can be replaced with types generated by `openapi-typescript`.
- The main JS chunk is about 720 kB (215 kB gzipped). Pages and the setup checklist load on demand; splitting the chart library out of the dashboard is the next step.
- Receipts and PDF statements use the browser's print-to-PDF; the CSV statement comes from the API.
- Tests cover the money and allocation logic (`npm test`, Vitest): kobo parsing, rounding and the over-allocation maths. Component tests (Testing Library) for the forms are the next step.
