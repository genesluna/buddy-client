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

## Commands

```bash
pnpm dev                    # Start development server with Turbopack
pnpm dev:local              # Same, but against the API running locally on port 8080
pnpm build                  # Production build
pnpm lint                   # Run ESLint
pnpm test                   # Run Jest tests
pnpm test:watch             # Run tests in watch mode
pnpm test:coverage          # Run tests with coverage report
pnpm validate:architecture  # Validate architecture conventions
```

> For detailed architecture conventions and naming patterns, see [ARCHITECTURE.md](ARCHITECTURE.md). For design tokens and base components, see [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

## Architecture

### Hybrid FSD Architecture

The project uses a hybrid Feature-Sliced Design architecture adapted for Next.js App Router. This provides clear layer separation while maintaining App Router conventions.

### Directory Structure

```
app/
├── _entities/        # Layer 1: Domain models, data operations, and domain state
│   ├── account/
│   │   ├── model.ts     # AccountRequest, ConfirmEmailRequest, ResendVerificationRequest
│   │   └── mutations.ts # registerAccount, requestEmailVerification, confirmEmailVerification
│   ├── auth/
│   │   ├── model.ts        # AuthRequest, AuthResponse, ProfileResponse, ProfileType
│   │   ├── mutations.ts    # login, logout API operations
│   │   ├── auth-context.tsx # React Context for auth state
│   │   ├── use-auth.ts     # useAuth hook
│   │   ├── use-logout.ts   # useLogout hook
│   │   └── user-storage.ts # localStorage management for user data
│   ├── pet/
│   │   ├── model.ts     # Pet, PetImage, PetPage, PetInfiniteResponse interfaces
│   │   ├── queries.ts   # Read operations (fetchPets, fetchPetById, fetchPetsInfinite)
│   │   ├── mutations.ts # Write operations (create, update, delete)
│   │   └── query-keys.ts # PET_QUERY_KEYS constants
│   ├── shelter/
│   │   └── model.ts     # Shelter, ShelterFull interfaces
│   └── user/
│       └── model.ts     # User, UserCredentials, UserRegistration interfaces
│
├── _widgets/         # Layer 2: Composed UI blocks
│   ├── layouts/      # Layout components
│   │   ├── horizontal-layout.tsx  # Layout for auth pages (logo left, content right)
│   │   └── vertical-layout.tsx    # Main page layout (header, content, footer)
│   ├── page-header/  # Header with navigation (main-nav, hamburger-nav)
│   └── page-footer/  # Footer with social links
│
├── _components/      # Layer 3: Shared base UI components
│   └── ui/           # shadcn/ui: Button, Field, Input, InputGroup, Textarea, Checkbox, Select, Skeleton, Spinner, Toaster; BackButton, ImageSkeleton
│
├── _hooks/           # Shared custom hooks (use-scroll-top)
├── _lib/             # Pure utilities and providers (no entity dependencies)
│   ├── api/
│   │   └── axios-instance.ts  # Configured axios with 401 refresh interceptor
│   ├── providers/
│   │   └── react-query-provider.tsx  # TanStack Query setup
│   ├── error-reporting.ts  # Error reporting utility
│   └── utils.ts       # cn(), calculateAge(), buildSearchParamsPath()
├── _types/           # Shared TypeScript types
├── _assets/          # Static assets (images, SVGs)
│
└── [feature]/        # Layer 4: Feature routes (UI, pages, flow orchestration)
    ├── pet/
    │   ├── _components/   # Feature-specific UI components
    │   ├── _hooks/        # Feature-specific hooks (use-pet-data)
    │   ├── _config/       # Feature config (filter-options)
    │   ├── details/       # Pet detail page
    │   └── adoption/      # Pet adoption form
    ├── auth/              # UI pages and user flows (uses _entities/auth for API)
    │   ├── login/         # Login page with _components/, _hooks/
    │   ├── register/      # Registration page with _components/, _hooks/, _config/
    │   ├── verify-email/  # Email verification page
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

**Data Fetching**: Uses TanStack Query (React Query) with custom hooks in `_hooks/` directories. The `ReactQueryProvider` in `app/_lib/providers/` wraps the app with a 60-second default stale time.

**API Layer**: Entity data functions are split by operation type - `queries.ts` for read operations and `mutations.ts` for write operations. Both use Axios. API base URL is configured via `NEXT_PUBLIC_API_URL` environment variable.

**Styling**: Tailwind CSS 4 with CSS-based theme configuration in `styles/globals.css` using `@theme` directive. Custom colors, fonts, and utilities are defined as CSS variables. The `cn()` utility in `app/_lib/utils.ts` merges Tailwind classes using clsx and tailwind-merge. Colors, typography, icons and the base UI components are documented in [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

**Forms**: React Hook Form with Zod validation (`@hookform/resolvers`).

### Environment Variables

- `NEXT_PUBLIC_API_URL` - Backend API base URL, including the `/api/v1` suffix

The browser never calls the API directly. `next.config.mjs` rewrites `/backend/*` on the front's own origin to `NEXT_PUBLIC_API_URL`, and swaps the variable for `/backend` in the bundle. This runs in every environment (local, preview, production), because the API's auth cookies are `SameSite=Strict` and the browser drops them when the API is another site. So API calls only work from the browser: server code would get the relative `/backend` path. The proxy forwards the browser's `Origin` header, so the front's origin must stay on the backend CORS allowlist: an origin missing from it gets `403 Invalid CORS request` on POSTs such as login.

Local development needs a `.env.local` file (gitignored). Copy `.env.example` and fill it in.

Anything prefixed with `NEXT_PUBLIC_` is inlined into the JavaScript that ships to the browser, so it is readable by anyone who opens devtools. Never put a credential, shared secret or client identity token behind that prefix. Caller identity belongs in the JWT that the backend already issues on `/auth/login` and stores in httpOnly cookies.

### Testing

Tests are co-located with source files using the `.test.ts` or `.test.tsx` extension.

**Test Stack**:
- Jest with TypeScript (ts-jest)
- React Testing Library for component tests
- axios-mock-adapter for API mocking

**Test Locations**:
- Entity mutations: `_entities/*/mutations.test.ts`
- Auth entity: `_entities/auth/*.test.ts` (context, hooks, storage)
- API instance: `_lib/api/axios-instance.test.ts`
- Feature components: `[feature]/_components/*.test.tsx`
- Feature hooks: `[feature]/_hooks/*.test.tsx`
- Validation schemas: `[feature]/_config/*.test.ts`

## Git Workflow

- **main**: Stable production branch
- **develop**: Development branch (PR target)
- **feature/\***: New features (branch from develop)
- **fix/\***: Bug fixes (branch from develop)
- **hotfix/\***: Urgent fixes (branch from main)

PRs to `develop` are squashed, and PRs to `main` (the "Deploy: Dev to Main" PR) land as a merge commit. The GitHub rulesets only allow those methods on each branch.

### Releases

Every push to `main` runs semantic-release (`.github/workflows/release.yml`, config in `.releaserc.json`). It reads the conventional titles of the PRs squashed into `develop` since the last tag, creates the `vX.Y.Z` tag and a GitHub Release with notes in Portuguese. It commits nothing and publishes nothing to npm.

| PR titles since the last release | New version |
|---|---|
| only `fix:`, `perf:` or `revert:` | patch |
| at least one `feat:` | minor |
| a `!` (`feat!:`) or `BREAKING CHANGE` in the PR description | minor while the app is on 0.x, major from 1.0.0 on |
| only `refactor:`, `docs:`, `style:`, `test:`, `build:`, `ci:`, `chore:` | none (the deploy still happens) |

The `PR title` check (a required check on `develop`) blocks a PR whose title is outside this format, because the squashed title is what semantic-release reads. While the app is on 0.x, `.releaserc.json` has a release rule that turns a breaking change into a minor; delete it in the release that should become 1.0.0. If the release job fails or times out after it pushed the tag but before the GitHub Release exists, its last step deletes that tag, and the next push to `main` (or a re-run) releases the version again. If that step did not run, delete the tag by hand (`git push origin :refs/tags/vX.Y.Z`) and re-run the workflow.

The baseline tag `v0.1.4` sits on develop's `04514fd`, not on main: the old deploys were squashed into main, so only that develop commit has the shipped history as ancestors, and the first merge-commit deploy then announces only what is new.

Hotfix PRs into `main` land as merge commits, so their commit messages must be conventional too. Never squash the deploy PR into `main` (only the admin bypass allows it): it hides every title behind "Deploy: Dev to Main", and before the first merge-commit release it would even re-release old commits from the last 2024 tag.
