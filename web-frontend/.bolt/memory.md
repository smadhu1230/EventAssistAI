# Project memory

## Product intent & audience

- EventAssist AI — Intelligent Event Query Management System; frontend for an ML-based event help desk, built as a portfolio/interview demo by Madhumitha S.
- Real product: Java (Core Java + JDBC + MySQL + custom Multinomial Naive Bayes) backend exists separately; this app is frontend-only and must never replace or emulate it.
- Six query categories: Certificate, Registration, Payment, Venue, Schedule, Technical Support. Low-confidence (<50%) or unclassified queries route to manual review (backend decides).
- Audience: event organizers (dashboard/review/analytics) and participants (submit query); secondary audience is technical reviewers evaluating code quality.

## Brand personality & voice

- Professional, precise, and honest — especially about AI behavior (no fake predictions, no fake saves).
- Authorial credit matters: footer reads "Developed by Madhumitha S."; About page notes frontend is AI-assisted while the Java ML backend was developed separately.

## Visual design & UX direction

- SaaS dashboard style: dark navy collapsible sidebar, light background, white cards, blue primary accent; status colors — green (resolved), orange (pending), purple (manual review).
- Inter typography, Lucide icons, subtle animations/hover effects, clean spacing, minimal clutter.
- Fully responsive mobile + desktop.
- Sidebar nav: Dashboard, Submit Query, All Queries, Manual Review, Analytics, About Project.
- Custom SVG-based charts (no chart libraries); tables use pagination + detail drawer.
- Every page must handle loading, empty, and error states.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript + Tailwind; `@/` path alias; lucide-react only — no extra UI/chart packages.
- No Supabase/Firebase/external AI/auth services; no JS-side classifier implementation.
- Centralized API service with relative `/api` URLs: `/api/health`, `/api/stats`, `/api/queries`, `/api/queries/classify`, `/api/queries/:id/review`, `/api/queries/:id/resolve`. Switch to live data via dev proxy/reverse proxy.
- Demo mode: when backend is unreachable, pages show an amber "Demo data" banner and use built-in sample records; submit/review/resolve return honest errors, never fake success.
- Manual review preserves original AI prediction separately from the corrected category.
- Analytics separates historical model evaluation (30 test queries, 86.67% accuracy, 86.57% macro F1, 93.75% auto-prediction accuracy, 53.33% automation coverage, 50% threshold) from live operational statistics.
- Build and typecheck verified passing.

## Open questions & assumptions

- Backend endpoint shapes/contracts not yet confirmed — API service may need adjustment when the Java REST API is finalized.
- Auth for organizers/participants not currently implemented; unclear if the Java backend will require it.
- Assumed single-organizer usage; multi-tenancy/roles not addressed.
- FAQ suggestion source (backend-provided vs static) to be confirmed at integration time.