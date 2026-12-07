# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Buddy is a pet adoption web application built with Next.js 15 (App Router), React 19, and Tailwind CSS 4. The project connects animal shelters with potential adopters in Brazil.

### Backend API

The backend is a separate Spring Boot service: **https://github.com/hywenklis/buddy-api** (public).

Clone it when you need to check the real contract instead of guessing: endpoint paths, request and response shapes, enum values, auth rules and CORS.

Useful paths inside that repo:

| What | Where |
|---|---|
| Endpoints | `src/main/java/com/buddy/api/web/**/controllers/*Controller.java` |
| Request and response shapes | `src/main/java/com/buddy/api/web/**/{requests,responses}/` |
| Enums (for example `ProfileTypeEnum`) | `src/main/java/com/buddy/api/domains/**/enums/` |
| Public vs authenticated routes | `src/main/java/com/buddy/api/commons/configurations/security/SecurityConfig.java` |
| CORS allowlist | `src/main/resources/application-local.yml` under `buddy.security.cors.allowed-origins` |

Two gotchas that cost time:

- Controllers map to `/v1/...`, and `application-local.yml` sets `server.servlet.context-path: /api`. So the full path is `/api/v1/...`, which is why `NEXT_PUBLIC_API_URL` already ends in `/api/v1`.
- The deployed backend does not always match `application-local.yml`. Verify the live behaviour with curl before blaming the client. Example: `curl -s -o /dev/null -w "%{http_code}" -H "Origin: http://localhost:3000" "$NEXT_PUBLIC_API_URL/pets"`. A 403 with body `Invalid CORS request` means the origin is not on the backend allowlist. The app goes through the `/backend` proxy (see Environment Variables), but the proxy forwards the browser's `Origin`, so this check still applies to it.

## Design before code (Elephant-Goldfish Model)

This repository uses the [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model) (EGM) plugin. Before any code change, a design for it must exist in `docs/designs/`. The design is committed in the same PR as the code and is approved together with the code when the PR is reviewed. There is no separate approval step: once the design exists, go on to the code without waiting.

| Change | Step before code | What lands in `docs/designs/` |
|---|---|---|
| Large feature: a new route or user flow, or a change across more than one feature folder | `/egm:egm-brainstorm`, `/egm:egm-draft`, then `/egm:egm-review` (findings worked through with `/egm:egm-resolve`) | `<topic>.md`, the design document |
| Any other code change: a small feature, a fix or a refactor | `/egm:egm-lite` (`checklist`, then `review`) | `<topic>.md`, the final checklist |
| Only docs, dependencies, CI or tooling config | none | nothing |

- Only a person can start an EGM skill (they set `disable-model-invocation`). When a code task has no design in `docs/designs/`, stop and ask the user to run the matching command. Do not write the design by hand instead.
- Every time you ask the user to run an EGM skill, at any step, hand over the command ready to paste, with the text that moment needs. For `/egm:egm-brainstorm` and `/egm:egm-lite`: the goal, the files and folders in scope, the decisions already made, what is out of scope, and the design path `docs/designs/<topic>.md`. For `/egm:egm-review`: the design path and the list of context files. For `/egm:egm-resolve` and `/egm:egm-drift-report`: the report or folder path.
- Briefs, drafts and review reports stay in the gitignored artifact directory below. Only the final design goes to `docs/designs/`.
- Name a design after the part of the app it describes, in Portuguese kebab-case with the words a user would use (`recuperacao-de-senha.md`, not `esqueci-a-senha-pr7.md` or `pet-queries.md`). No PR number, branch name or technical jargon in the name. Every new design gets a row in the index in `docs/designs/README.md`. The full rule is in that README.
- When the code stops matching a design, update the design in the same PR.
- At the end of every PR that needed an EGM step, after every review and right before the push (a review can still change the code and make the report stale), ask the user to run `/egm:egm-drift-report` over that PR's design and the `README.md` of every folder the PR touched (give the command ready to paste, with those paths). When the README or design is wrong, fix it in the same PR. When the code is wrong, fix it or add it to `KNOWN-ISSUES.md`.
- Each folder with code has a `README.md` contract (interface, invariants, side effects), first written with `/egm:egm-bootstrap`. A PR that changes one of those updates that README. Invariants list only behaviour other code relies on. Wrong behaviour never goes there.
- `KNOWN-ISSUES.md` lists behaviour that is wrong today, by folder. Read the folder's section before changing it, delete a line in the same PR that fixes it, and add there what a drift report finds wrong in the code. Security flaws never go there (public repo): they go to a private GitHub security advisory.

EGM artifact directory: .egm

## Commands

```bash
pnpm dev                    # Start development server with Turbopack
pnpm dev:local              # Same, but against the API running locally on port 8080
pnpm build                  # Production build
pnpm start                  # Serve the production build
pnpm lint                   # Run ESLint
pnpm typecheck              # Type-check everything, tests included (next build skips *.test.* files)
pnpm test                   # Run Jest tests
pnpm test:watch             # Run tests in watch mode
pnpm test:coverage          # Run tests with coverage report
pnpm validate:architecture  # Validate architecture conventions
pnpm qg                     # Quality gate over the committed diff against origin/develop (qg:coverage, qg:smells, qg:duplication, qg:security)
pnpm test:qg                # Run the quality gate's own tests
```

`pnpm qg` already runs the whole Jest suite (coverage lane), so do not run `pnpm test` before or after it. It needs a clean working tree and Docker for the security lane. Lanes, configuration and the CI wiring are in [.github/quality-gate/README.md](.github/quality-gate/README.md).

> For detailed architecture conventions and naming patterns, see [ARCHITECTURE.md](ARCHITECTURE.md). For design tokens and base components, see [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

## Architecture

### Hybrid FSD Architecture

The project uses a hybrid Feature-Sliced Design architecture adapted for Next.js App Router. This provides clear layer separation while maintaining App Router conventions.

### Directory Structure

```
app/
├── _entities/        # Layer 1: Domain models, data operations, and domain state
│   ├── account/
│   │   ├── model.ts     # AccountRequest, ConfirmEmailRequest, ResendVerificationRequest, ForgotPasswordRequest, ResetPasswordRequest
│   │   └── mutations.ts # registerAccount, requestEmailVerification, confirmEmailVerification, requestPasswordReset, resetPassword
│   ├── auth/
│   │   ├── model.ts        # AuthRequest, AuthResponse, ProfileResponse, ProfileType, CurrentAccount
│   │   ├── mutations.ts    # login, logout API operations
│   │   ├── queries.ts      # authQueries.me(): GET /auth/me, the source of truth for the session; reloadSession()
│   │   ├── query-keys.ts   # AUTH_QUERY_KEYS and AUTH_MUTATION_KEYS constants
│   │   ├── session-copy.ts # Copy of the /me body in localStorage (buddy_session), never a token
│   │   ├── use-session.ts  # useSession hook
│   │   ├── use-logout.ts   # useLogout hook
│   │   └── profiles.ts     # isShelterOnly, missingProfileTypes, choosesProfileAfterLogin, canChooseProfile
│   ├── pet/
│   │   ├── model.ts     # Pet, PetImage, PetPage, PetInfiniteResponse interfaces
│   │   ├── queries.ts   # petQueries: queryOptions for the list and the detail
│   │   ├── mutations.ts # Write operations (none yet)
│   │   └── query-keys.ts # PET_QUERY_KEYS constants
│   ├── profile/
│   │   ├── model.ts     # ProfileRequest
│   │   └── mutations.ts # registerProfile: POST /profiles/register
│   ├── shelter/
│   │   └── model.ts     # Shelter, ShelterFull interfaces
│   ├── terms/
│   │   ├── model.ts     # TermsVersion interface
│   │   ├── queries.ts   # termsQueries: queryOptions for the active terms
│   │   └── query-keys.ts # TERMS_QUERY_KEYS constants
│   └── user/
│       └── model.ts     # User, UserCredentials, UserRegistration interfaces
│
├── _widgets/         # Layer 2: Composed UI blocks
│   ├── layouts/      # Layout components
│   │   ├── horizontal-layout.tsx  # Layout for auth pages (logo left, content right)
│   │   └── vertical-layout.tsx    # Main page layout (header, content, footer)
│   ├── page-header/  # Header with navigation (main-nav, hamburger-nav) and the account menu (account-menu, header-account, use-sign-out)
│   └── page-footer/  # Footer with social links
│
├── _components/      # Layer 3: Shared base UI components
│   └── ui/           # shadcn/ui: Button, Dialog, DropdownMenu, Field, Input, InputGroup, Textarea, Checkbox, Label, Popover, Select, Separator, Skeleton, Spinner, Toaster; BackButton, ImageSkeleton, ScreenSkeleton, RetryError
│
├── _hooks/           # Shared custom hooks (use-scroll-top)
├── _lib/             # Pure utilities and providers (no entity dependencies)
│   ├── api/
│   │   ├── api-errors.ts      # hasApiFieldError(): the API error names a given field
│   │   └── axios-instance.ts  # Configured axios with 401 refresh interceptor
│   ├── providers/
│   │   └── react-query-provider.tsx  # TanStack Query setup
│   ├── error-reporting.ts  # Error reporting utility
│   ├── image-hosts.json  # Photo hosts, read by next.config.mjs (remotePatterns) and isValidImageUrl()
│   ├── safe-redirect.ts  # safeRedirectPath(): same-site destination after login; withRedirect(): path with ?redirect=
│   └── utils.ts       # cn(), calculateAgeFromBirthDate(), birthDateToHumanReadableAge(), buildSearchParamsPath(), isValidImageUrl(), pickPetFilters()
├── _types/           # Shared TypeScript types
├── _assets/          # Static assets (images, SVGs)
│
└── [feature]/        # Layer 4: Feature routes (UI, pages, flow orchestration)
    ├── pet/
    │   ├── _components/   # Feature-specific UI components
    │   ├── _config/       # Feature config (filter-options; adoption/_config has the adoption states)
    │   ├── details/       # Pet detail page
    │   └── adoption/      # Adoption page: needs login, shows a notice per account state
    ├── auth/              # UI pages and user flows (uses _entities/auth for API)
    │   ├── login/         # Login page with _components/, _hooks/
    │   ├── choose-profile/  # Choose the profile types (USER, SHELTER) after login
    │   ├── register/      # Registration page with _components/, _hooks/, _config/
    │   ├── verify-email/  # Email verification page
    │   ├── forgot-password/  # Request a password reset link
    │   ├── reset-password/   # Set a new password from the email link
    │   └── verification-pending/  # Pending verification page
    ├── contact/
    └── about/
```

Underscore-prefixed folders are private and not treated as routes by Next.js.

### Layer Import Rules

- `_lib/` → Can only import from `_types/` (pure utilities, no entity dependencies)
- `_entities/` → Can import from `_lib/`, `_types/`
- `_components/` → Can import from `_lib/`, `_types/`, `_assets/`
- `_hooks/` → Can import from `_lib/`, `_types/`, `_entities/`
- `_widgets/` → Can import from `_entities/`, `_components/`, `_hooks/`, `_lib/`, `_types/`, `_assets/`
- Feature routes → Can import from all layers above

### Key Patterns

**Data Fetching**: Uses TanStack Query (React Query). Each entity exposes `queryOptions` / `infiniteQueryOptions` in `_entities/*/queries.ts`, with the key and the function together, and features call `useQuery` / `useInfiniteQuery` with them, adding only screen concerns such as `enabled`. The `ReactQueryProvider` in `app/_lib/providers/` wraps the app with a 60-second default stale time.

**API Layer**: Entity data functions are split by operation type: `queries.ts` for read operations and `mutations.ts` for write operations. Both use the `api` Axios instance from `app/_lib/api/axios-instance.ts`. API base URL is configured via `NEXT_PUBLIC_API_URL` environment variable.

**Styling**: Tailwind CSS 4 with CSS-based theme configuration in `styles/globals.css` using `@theme` directive. Custom colors, fonts, and utilities are defined as CSS variables. The `cn()` utility in `app/_lib/utils.ts` merges Tailwind classes using clsx and tailwind-merge. Colors, typography, icons and the base UI components are documented in [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

**Forms**: React Hook Form with Zod validation (`@hookform/resolvers`).

**Client state**: Zustand is installed for state that lives only in the browser (no store exists yet). Server data stays in TanStack Query.

**Toasts**: Sonner, through the `Toaster` in `app/layout.tsx`. When to use a toast and when to show the error inside the form is in "Padrões de tela" in [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

### Environment Variables

- `NEXT_PUBLIC_API_URL`: Backend API base URL, including the `/api/v1` suffix

The browser never calls the API directly. `next.config.mjs` rewrites `/backend/*` on the front's own origin to `NEXT_PUBLIC_API_URL`, and swaps the variable for `/backend` in the bundle. This runs in every environment (local, preview, production), because the API's auth cookies are `SameSite=Strict` and the browser drops them when the API is another site. So API calls only work from the browser: server code would get the relative `/backend` path. The proxy forwards the browser's `Origin` header, so the front's origin must stay on the backend CORS allowlist: an origin missing from it gets `403 Invalid CORS request` on POSTs such as login.

Local development needs a `.env.local` file (gitignored). Copy `.env.example` and fill it in.

Anything prefixed with `NEXT_PUBLIC_` is inlined into the JavaScript that ships to the browser, so it is readable by anyone who opens devtools. Never put a credential, shared secret or client identity token behind that prefix. Caller identity belongs in the JWT that the backend already issues on `/auth/login` and stores in httpOnly cookies.

### Testing

Tests are co-located with source files using the `.test.ts` or `.test.tsx` extension.

**Test Stack**:
- Jest configured with `next/jest`, which also loads `next.config.mjs`
- React Testing Library for component tests
- axios-mock-adapter for API mocking
- `jest.global-setup.ts` sets the time zone to `America/Sao_Paulo`, so date code is tested as it runs in Brazil (the CI machine is UTC). Setting `process.env.TZ` inside a test file has no effect

Tests need `NEXT_PUBLIC_API_URL`, and Jest does not read `.env.local` (Next skips it when `NODE_ENV=test`). Always run them as `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test`, the same value the CI uses.

**Test Locations**:
- Entity data functions: `_entities/*/mutations.test.ts`, `_entities/*/queries.test.ts`
- Auth entity: `_entities/auth/*.test.ts(x)` (session copy, /me query, useSession, logout, profile rules)
- API instance, API error helpers and utilities: `_lib/api/*.test.ts`, `_lib/*.test.ts`
- Base components and widgets: `_components/ui/*.test.tsx`, `_widgets/**/*.test.tsx`
- Error pages: `error.test.tsx` next to each `error.tsx`
- Route pages: `page.test.tsx` next to each `page.tsx`
- Feature components: `[feature]/_components/*.test.tsx`
- Feature hooks: `[feature]/_hooks/*.test.tsx`
- Validation schemas and pure rules: `[feature]/_config/*.test.ts` (for example `pet/adoption/_config`)

## Keeping the docs current

A PR that changes something a doc describes updates that doc in the same PR. Before opening the PR, check this table:

| If the PR changes | Update |
|---|---|
| A token in `styles/globals.css`, a component in `app/_components/ui/`, or any screen pattern (where a toast or an error goes, the `HorizontalLayout` screens, loading and error screens, a disabled button with a tip, the widths to check) | `DESIGN-SYSTEM.md` (screen patterns go in "Padrões de tela") |
| Folders, layer import rules (`scripts/validate-architecture.ts`, `eslint.config.mjs`), naming, or code that `ARCHITECTURE.md` shows as an example | `ARCHITECTURE.md`, and the tree and rules in this file |
| Branches, PR title, merge method or releases (`.releaserc.json`, `.github/workflows/`, GitHub rulesets) | `CONTRIBUTING.md`, and "Git Workflow" in this file |
| Stack, Node or pnpm version, `package.json` scripts or environment variables | `README.md`, "Commands" and "Environment Variables" in this file, and `.env.example` |
| What a folder offers, what must not break in it, or what it touches outside itself | That folder's `README.md` |
| A bug found or fixed | `KNOWN-ISSUES.md` |
| Behaviour that a design in `docs/designs/` describes | That design |

A rule that other contributors must follow goes in these docs, not in a message to someone.

## Git Workflow

- **main**: Stable production branch
- **develop**: Development branch (PR target)
- **feature/\***: New features (branch from develop)
- **fix/\***: Bug fixes (branch from develop)
- **hotfix/\***: Urgent fixes (branch from main)

The contributor-facing version of these rules (PR title, merge method, releases, quality gate) is in [CONTRIBUTING.md](CONTRIBUTING.md). Change both together.

Before opening any PR, run the quality gate locally: `git fetch origin`, commit everything, then `pnpm qg` with Docker running. Open the PR only when it passes (the patch coverage warning does not block). When a lane fails, fix it, `git commit --amend --no-edit` and rerun only that lane (`pnpm qg:smells`, for example). Do not run `pnpm test` around it: the coverage lane already runs the whole suite.

PRs to `develop` are squashed, and PRs to `main` (the "Deploy: Dev to Main" PR) land as a merge commit. The GitHub rulesets only allow those methods on each branch, and on both branches they require the `gate / quality-gate` check (the quality gate).

### Releases

Every push to `main` runs semantic-release (`.github/workflows/release.yml`, config in `.releaserc.json`). It reads the conventional titles of the PRs squashed into `develop` since the last tag, creates the `vX.Y.Z` tag and a GitHub Release with notes in Portuguese. It commits nothing and publishes nothing to npm.

| PR titles since the last release | New version |
|---|---|
| only `fix:`, `perf:` or `revert:` | patch |
| at least one `feat:` | minor |
| a `!` (`feat!:`) or `BREAKING CHANGE` in the PR description | minor while the app is on 0.x, major from 1.0.0 on |
| only `refactor:`, `docs:`, `style:`, `test:`, `build:`, `ci:`, `chore:` | none (the deploy still happens) |

The `Conventional PR title` check (workflow `PR title`, required on `develop`) blocks a PR whose title is outside this format, because the squashed title is what semantic-release reads. While the app is on 0.x, `.releaserc.json` has a release rule that turns a breaking change into a minor; delete it in the release that should become 1.0.0. If the release job fails or times out after it pushed the tag but before the GitHub Release exists, its last step deletes that tag, and the next push to `main` (or a re-run) releases the version again. If that step did not run, delete the tag by hand (`git push origin :refs/tags/vX.Y.Z`) and re-run the workflow.

The baseline tag `v0.1.4` sits on develop's `04514fd`, not on main: the old deploys were squashed into main, so only that develop commit has the shipped history as ancestors, and the first merge-commit deploy then announces only what is new.

Hotfix PRs into `main` land as merge commits, so their commit messages must be conventional too. Never squash the deploy PR into `main` (only the admin bypass allows it): it hides every title behind "Deploy: Dev to Main", and before the first merge-commit release it would even re-release old commits from the last 2024 tag.
