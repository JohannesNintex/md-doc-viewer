<!--
Sync Impact Report
==================
Version change: (none) → 1.0.0
Added sections: Core Principles (I–V), Tech Stack Constraints, Development Workflow, Governance
Removed sections: N/A (initial constitution)
Templates requiring updates:
  ✅ .specify/templates/plan-template.md — Constitution Check gates align with principles below
  ✅ .specify/templates/spec-template.md — no structural change required; principles guide scope
  ✅ .specify/templates/tasks-template.md — minimal testing guidance aligns with Principle V
  ✅ .specify/templates/agent-file-template.md — no updates needed
Deferred TODOs: none
-->

# Nintex Docs Viewer Constitution

## Core Principles

### I. Security-First (NON-NEGOTIABLE)

All code MUST be written with security as the primary constraint, not an afterthought.

- GitHub API tokens MUST never be embedded in client-side code or committed to source.
  Use environment variables exclusively (`GITHUB_TOKEN`, etc.).
- All external data (GitHub API responses, markdown content) MUST be treated as untrusted.
  Markdown rendering MUST sanitize HTML to prevent XSS (use a proven sanitizer such as
  `rehype-sanitize`; do not disable sanitization for convenience).
- Content Security Policy (CSP) headers MUST be configured via Next.js middleware or
  `next.config.ts`; `unsafe-inline` scripts are prohibited.
- GitHub API calls MUST be server-side only (Next.js Server Components or Route Handlers).
  The client MUST never receive raw API tokens or unfiltered API responses.
- Rate-limit awareness: cache GitHub API responses (ISR or `revalidate`) to avoid hitting
  rate limits and to protect against denial-of-service amplification.

### II. Performance & Speed

The application MUST be fast by default; performance regressions require explicit justification.

- Pages MUST be statically generated or incrementally statically regenerated (ISR) wherever
  possible. Dynamic server rendering is only acceptable when data cannot be cached.
- Images, fonts, and static assets MUST use Next.js built-in optimization (`next/image`,
  `next/font`). No external font CDN calls at runtime.
- JavaScript shipped to the client MUST be minimal. Prefer React Server Components; only
  opt into `"use client"` when interactivity cannot be achieved server-side.
- Core Web Vitals targets: LCP < 2.5 s, CLS < 0.1, INP < 200 ms on mid-range hardware.
- Markdown parsing and rendering MUST happen server-side; never ship a full markdown parser
  to the browser.

### III. Clean & Minimal Code

Code MUST express intent clearly with the least complexity necessary (YAGNI).

- No speculative abstractions: helpers, hooks, and utilities are only created when the same
  logic appears in three or more places.
- Files MUST have a single clear responsibility. Components that mix data-fetching,
  business logic, and presentation are prohibited.
- TypeScript MUST be used throughout with strict mode enabled (`"strict": true` in
  `tsconfig.json`). `any` types are prohibited except at verified external boundaries
  with an explicit comment justifying the exception.
- Dependencies MUST be justified. Before adding a package, confirm no native platform
  API or already-present library satisfies the need. Transitive dependency bloat is
  a defect, not a trade-off.
- Dead code, commented-out code blocks, and unused imports MUST be removed before merge.

### IV. Web Standards & Accessibility

The application MUST be interoperable, standards-compliant, and usable by all visitors.

- Semantic HTML MUST be used. Navigation, headings, lists, and landmark elements are
  required; `<div>` soup is prohibited.
- All interactive elements MUST be keyboard-navigable and carry appropriate ARIA attributes
  where native semantics are insufficient.
- Colour contrast MUST meet WCAG 2.1 AA (minimum 4.5:1 for normal text).
- The site MUST be fully functional without JavaScript enabled for read-only content pages
  (progressive enhancement).
- Canonical URLs, `<meta>` descriptions, and Open Graph tags MUST be present on every
  rendered page to support discoverability.

### V. Targeted, Minimal Testing

Tests MUST exist only for critical paths. Test coverage for its own sake is prohibited.

- Tests MUST be written for: (a) markdown-to-HTML rendering pipeline (correct sanitization
  and output), (b) GitHub API data-fetching utilities (correct error handling and caching
  behaviour), and (c) navigation/routing correctness for dynamically generated pages.
- Unit tests are preferred over integration tests; integration tests are preferred over
  end-to-end tests. Only add the next tier when lower-tier tests cannot cover the risk.
- Test files MUST live adjacent to the code they test (`*.test.ts` / `*.spec.ts`).
- No snapshot tests for UI components unless the snapshot covers a security-critical
  rendering output.
- The test suite MUST remain fast: total CI test run MUST complete in under 60 seconds.

## Tech Stack Constraints

This section defines the mandatory and prohibited technology choices for this project.

**Mandatory**:

- Framework: Next.js (App Router) with TypeScript in strict mode.
- Styling: Tailwind CSS only. No CSS-in-JS runtime libraries (e.g., styled-components,
  Emotion). Global styles are limited to `app/globals.css`.
- Markdown pipeline: `remark` / `rehype` ecosystem for parsing and rendering.
  `rehype-sanitize` MUST be included and configured.
- GitHub integration: Octokit (`@octokit/rest`) or the GitHub REST API via native `fetch`
  with server-side token injection.
- Linting & formatting: ESLint (project config) + Prettier. No lint warnings are
  permitted on main branch.

**Prohibited**:

- Client-side markdown parsers (e.g., `marked` shipped to the browser).
- CSS frameworks other than Tailwind (Bootstrap, Material UI full bundle, etc.).
- `any` TypeScript type without a justification comment.
- Direct DOM manipulation outside of React lifecycle.
- `dangerouslySetInnerHTML` without explicit sanitization upstream in the pipeline.

## Development Workflow

Code quality gates that MUST pass before any feature is considered complete.

1. **Lint gate**: `next lint` MUST report zero errors and zero warnings.
2. **Type gate**: `tsc --noEmit` MUST exit clean.
3. **Test gate**: All tests in `*.test.ts` / `*.spec.ts` files MUST pass.
4. **Build gate**: `next build` MUST succeed without warnings about bundle size or
   missing environment variables (use `.env.example` to document required vars).
5. **Security review**: Any code touching external input (GitHub content, URL params)
   MUST be reviewed against Principle I before merge.

Branch strategy: feature branches off `main`; no direct commits to `main`.
Commit messages MUST follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, etc.).

## Governance

This constitution supersedes all other documented or undocumented practices for this project.

- Amendments MUST increment the version according to semantic versioning rules defined
  in the Sync Impact Report comment at the top of this file.
- All pull requests MUST include a Constitution Check section in their description
  confirming compliance with each principle or documenting an approved exception.
- Exceptions to any NON-NEGOTIABLE principle require a written justification committed
  to `.specify/memory/` before the exception is merged.
- This constitution is reviewed at the start of each major feature cycle and updated
  if project constraints evolve.

**Version**: 1.0.0 | **Ratified**: 2026-04-21 | **Last Amended**: 2026-04-21
