# Tasks: GitHub Docs Viewer

**Feature Branch**: `001-github-docs-viewer`  
**Generated**: 2026-04-22  
**Planning**: Phase 2 output — auto-generated from `plan.md` + `spec.md` + `data-model.md` + `contracts/`

---

## Implementation Strategy

**MVP Scope**: User Story 1 (P1) only — URL validation and file tree navigation.

**Why User Story 1 is the MVP**: The entire application entry point depends on it. Once a user can submit a GitHub URL and see a navigable file tree, the MVP is immediately deployable and usable. Stories 2 and 3 are incremental enhancements.

**Delivery approach**:

1. **Phase 1 (Setup)**: Project scaffolding, dependencies, and TypeScript configuration.
2. **Phase 2 (Foundational)**: Core types, GitHub API utilities, and markdown processor — foundation for all stories.
3. **Phase 3 (User Story 1)**: Landing page, tree rendering, error handling — MVP complete.
4. **Phase 4 (User Story 2)**: Document rendering and navigation — production-ready.
5. **Phase 5 (User Story 3)**: Nested structure polish and auto-expand — real-world scale.
6. **Phase 6 (Polish)**: PAT support, caching, rate-limiting, and final polish.

**Parallel opportunities per story**:

- **Story 1**: T012–T014 can run in parallel (different components, no dependencies).
- **Story 2**: T032–T033 can run in parallel (separate Route Handler and component).
- **Story 3**: No parallelization needed — mostly verification and polish of existing tree logic.

**Independent test criteria**:

- **Story 1**: Navigate to landing page → submit valid public repo URL → tree renders in <3s → no error state.
- **Story 2**: Click any file in tree → markdown renders without raw syntax → scroll to bottom → content visible.
- **Story 3**: Load repo with nested `docs/api/guides/` structure → tree shows all levels → expand/collapse works → bookmark deep link → page reloads with correct tree state.

---

## Phase 1: Setup

**Goal**: Initialize project structure, dependencies, and development environment.

**Independent test**: Run `npm run dev`, navigate to `http://localhost:3000`, see landing page shell render without errors.

- [x] T001 Create app directory structure per plan.md (app/, lib/, components/)
- [x] T002 Initialize TypeScript 5.x with strict mode enabled (tsconfig.json)
- [x] T003 [P] Install core dependencies: Next.js 16.2.4, React 19, Tailwind CSS 4
- [x] T004 [P] Install markdown pipeline dependencies: unified, remark-parse, remark-gfm, remark-rehype, rehype-pretty-code, rehype-sanitize, rehype-stringify
- [x] T005 [P] Install UI framework: shadcn/ui components, Tailwind v4 CSS
- [x] T006 [P] Install testing framework: Vitest, @vitest/coverage-v8
- [x] T007 Configure Next.js 16 next.config.ts with cacheComponents: true
- [x] T008 Configure Vitest vitest.config.ts with environment: 'node'
- [x] T009 Configure Tailwind v4 in app/globals.css (no tailwind.config.ts needed)
- [x] T010 Initialize shadcn/ui components structure via npx shadcn@latest init
- [x] T011 Create .env.example documenting GITHUB*TOKEN and NEXT_PUBLIC*\* variables

---

## Phase 2: Foundational

**Goal**: Build core types, GitHub API utilities, and markdown processing pipeline. These are blocking prerequisites for all user stories.

**Independent test**: Run `npm run test`, all unit tests pass; run `npm run dev`, no build errors.

- [x] T012 [P] Create lib/types.ts with RepoSource, FileTreeNode, Document, ApiError interfaces
- [x] T013 [P] Create lib/github/url-parser.ts with parseGitHubUrl() function; include format validation and error handling
- [x] T014 [P] Create lib/github/api.ts with fetchTree() and fetchContent() functions (server-only, native fetch, token support)
- [x] T015 Create app/proxy.ts for CSP nonce generation and security headers (Next.js 16 pattern)
- [x] T015 Create app/proxy.ts for CSP nonce generation and security headers (Next.js 16 pattern)
- [x] T016 [P] Create lib/markdown/processor.ts with unified pipeline: remark-parse → remark-gfm → remark-rehype → rehype-pretty-code → rehype-sanitize → rehype-stringify
- [x] T017 [P] Create lib/markdown/plugins/rewrite-links.ts (remark plugin) to transform relative .md links to /view/{owner}/{repo}/{path}?root=...
- [x] T018 [P] Create lib/markdown/plugins/rewrite-images.ts (rehype plugin) to transform relative image paths to GitHub raw CDN URLs
- [x] T017 [P] Create lib/markdown/plugins/rewrite-links.ts (remark plugin) to transform relative .md links to /view/{owner}/{repo}/{path}?root=...
- [x] T018 [P] Create lib/markdown/plugins/rewrite-images.ts (rehype plugin) to transform relative image paths to GitHub raw CDN URLs
- [x] T019 Create app/api/github directory structure and prepare for Route Handlers
- [x] T020 [P] Unit test: lib/github/api.test.ts — test parseGitHubUrl() with valid/invalid/edge-case URLs
- [x] T021 [P] Unit test: lib/markdown/processor.test.ts — test rehype-sanitize XSS prevention, link rewriting, image rewriting with sample markdown

---

## Phase 3: User Story 1 — Enter a GitHub URL and Explore the Document Tree (P1)

**User goal**: Submit a valid GitHub directory URL and see a navigable file tree in the sidebar with no need to understand markdown or directory structure.

**Acceptance criteria** (from spec.md): Valid URL → tree renders with directories before files, alphabetically sorted; invalid URL → user-friendly error; private repo without token → offer PAT option; tree persists in URL so bookmarks work.

**Independent test**: Open `/` → paste `https://github.com/microsoft/vscode/tree/main/docs` → click Submit → file tree renders showing all .md files and folders under docs/ → click any file → page updates without full reload.

- [x] T022 Create app/page.tsx (landing page, Server Component) with URL input form shell
- [x] T023 [P] Create app/layout.tsx with metadata (canonical, OG tags), font imports, CSP nonce injection, Tailwind global styles import
- [x] T024 [P] Create components/url-form.tsx ('use client') with controlled form input, validation feedback, submit handler
- [x] T025 Create app/view/[owner]/[repo]/[...path]/page.tsx (doc viewer page, Server Component; awaits params Promise per Next.js 16)
- [x] T026 [P] Create app/api/github/tree/route.ts POST handler — validates TreeRequest, fetches from GitHub API, maps response to FileTreeNode[], handles errors
- [x] T027 [P] Create components/doc-tree.tsx ('use client') — receives FileTreeNode[] from server, renders collapsible tree, keyboard navigation (arrow keys, Enter), file selection
- [x] T028 Create app/view/[owner]/[repo]/[...path]/error.tsx — Error Boundary component mapping ApiError codes to user-friendly messages
- [x] T029 Create app/view/[owner]/[repo]/[...path]/loading.tsx — Suspense fallback skeleton (tree + content placeholders)
- [x] T030 Update components/url-form.tsx to call parseGitHubUrl() client-side, provide user feedback for INVALID_URL | NOT_GITHUB_URL errors before submit
- [x] T031 [P] Update app/view/[owner]/[repo]/[...path]/page.tsx to call fetchTree() server-side with 'use cache' directive, pass tree nodes to <DocTree> component
- [x] T032 Unit test (if story-specific): Manually verify tree renders correctly for microsoft/vscode/docs, facebook/react/docs, at least 2 public repos with nested structure
- [x] T032 Unit test (if story-specific): Manually verify tree renders correctly for microsoft/vscode/docs, facebook/react/docs, at least 2 public repos with nested structure

---

## Phase 4: User Story 2 — Navigate and Read a Markdown Document (P2)

**User goal**: Click any file in the tree and read its content rendered as clean, human-readable prose — no markdown syntax visible.

**Acceptance criteria** (from spec.md): File renders with all CommonMark elements (headings, lists, tables, code blocks with syntax highlighting, images); relative links navigate in-app; browser back button works; different file click updates view without full page reload.

**Independent test**: Load doc tree → click a .md file → markdown renders with formatting (headers, bold, lists visible) → click another file → content updates instantly → back button returns to previous file.

- [x] T033 [P] Create app/api/github/content/route.ts POST handler — validates ContentRequest, fetches from GitHub API, base64-decodes, returns raw markdown string + sha
- [x] T034 [P] Create lib/markdown/processMarkdown.ts wrapper function that calls the remark/rehype processor, handles errors, returns sanitized HTML string
- [x] T035 Create components/doc-viewer.tsx (Server Component) — receives renderedHtml + document title, renders via `dangerouslySetInnerHTML` (safe after rehype-sanitize), includes scroll area
- [x] T036 Update app/view/[owner]/[repo]/[...path]/page.tsx to call fetchContent() server-side with 'use cache', call processMarkdown(), pass result to <DocViewer>
- [x] T037 [P] Update components/doc-tree.tsx to support file selection — navigate to /view/[owner]/[repo]/[filePath]?root=... on file click (client-side navigation, no full page reload)
- [x] T033 [P] Create app/api/github/content/route.ts POST handler — validates ContentRequest, fetches from GitHub API, base64-decodes, returns raw markdown string + sha
- [x] T034 [P] Create lib/markdown/processMarkdown.ts wrapper function that calls the remark/rehype processor, handles errors, returns sanitized HTML string
- [x] T035 Create components/doc-viewer.tsx (Server Component) — receives renderedHtml + document title, renders via `dangerouslySetInnerHTML` (safe after rehype-sanitize), includes scroll area
- [x] T036 Update app/view/[owner]/[repo]/[...path]/page.tsx to call fetchContent() server-side with 'use cache', call processMarkdown(), pass result to <DocViewer>
- [x] T037 [P] Update components/doc-tree.tsx to support file selection — navigate to /view/[owner]/[repo]/[filePath]?root=... on file click (client-side navigation, no full page reload)
- [x] T038 [P] Implement router back button support: ensure browser history is populated correctly for tree navigation (Next.js app router handles this automatically)
- [x] T039 [P] Update rewrite-links.ts plugin to correctly transform relative .md links to /view/{owner}/{repo}/{newPath}?root={rootPath}&ref={ref} format
- [x] T040 [P] Update rewrite-images.ts plugin to correctly transform relative image paths to https://raw.githubusercontent.com/{owner}/{repo}/{ref}/{imagePath}
- [ ] T041 Unit test (if story-specific): Manually verify markdown rendering for sample files: tables render, code blocks have syntax highlighting, inline code, bold/italic visible, images load, relative links navigate in-app
      **User goal**: See and navigate the full folder hierarchy (up to 10 levels) in the sidebar, expand/collapse directories, and understand the documentation structure at a glance.

**Acceptance criteria** (from spec.md): All directory levels render; expand/collapse toggles without network request (lazy-load not needed); deep links auto-expand tree path; directories sort before files alphabetically.

**Independent test**: Load repo with nested structure (e.g., docs/api/v1/endpoints/...) → tree shows all levels → click a deep file → tree auto-expands path to show context → bookmark URL → reload in new tab → tree opens in same expanded state.

- [x] T042 Verify components/doc-tree.tsx correctly handles recursive FileTreeNode.children rendering (should already work from Story 1 foundation)
- [x] T043 Verify file tree sort order: directories first (alpha), then files (alpha), case-insensitive at each level
- [x] T044 Implement auto-expand for bookmarked deep links: when page.tsx loads with a deeply nested file path, automatically expand all ancestor directories in the tree
- [x] T045 [P] Add visual hierarchy to doc-tree.tsx: directory icons (folder), file icons (file), indentation per depth level; use shadcn/ui icons
- [ ] T046 [P] Test directory collapse/expand performance with large tree (500+ files across 10 levels); verify no lag with DOM manipulation
- [x] T047 Add breadcrumb or path indicator (e.g., "docs / api / endpoints / users.md") at top of doc viewer for clarity
- [ ] T048 Unit test (if needed): Load repo with deeply nested structure, verify tree renders all levels, verify sort order, verify auto-expand on bookmark load

---

## Phase 6: Polish & Cross-Cutting Concerns

**Goal**: PAT support, caching verification, error handling, performance, and final polish.

**Independent test**: All previous stories working; user supplies PAT for private repo → content renders; rate limit → friendly message; reload → content from cache (no API call); no console errors; keyboard navigation complete.

- [x] T049 [P] Create components/pat-dialog.tsx ('use client') — modal triggered on ACCESS_DENIED, accepts PAT, stores in React state (in-memory only), retries API call
- [x] T050 Update app/api/github/tree/route.ts and app/api/github/content/route.ts to read X-GitHub-Token header and pass to GitHub API (fallback to process.env.GITHUB_TOKEN if present)
- [x] T051 [P] Add rate-limit detection to route handlers: check X-RateLimit-Remaining header, include Retry-After in error response for 429/403 rate-limit errors
- [x] T052 Update error.tsx to handle RATE_LIMITED code and display user-friendly message with retry guidance
- [x] T053 [P] Verify `use cache` and `cacheLife('minutes')` applied correctly to fetchTree() and fetchContent() in lib/github/api.ts
- [x] T054 Add request validation to all Route Handlers: validate owner, repo, path formats; reject oversized requests; return 400 for invalid input
- [x] T055 [P] Add 404 and error.tsx fallback pages for unmatched routes
- [x] T056 Verify CSP headers in proxy.ts: nonce-based inline script CSP, no unsafe-inline, sandbox relaxations for GitHub content if needed
- [ ] T057 [P] Test responsive layout on mobile (sidebar collapsible, content readable, form usable on 375px width)
- [x] T058 Add favicon and web manifest (manifest.json); configure next-image placeholder strategy
- [ ] T059 Test keyboard navigation end-to-end: URL form via Tab/Enter, tree via arrow keys/Enter, document scroll via keyboard, no mouse required to reach any file
- [ ] T060 [P] Cross-browser verification: Chrome, Firefox, Safari on latest versions; ensure no console errors, all markdown renders, all interactions work
- [ ] T061 Verify no tokens appear in browser DevTools (Network tab, Storage, DOM, console) — manual security review
- [ ] T062 [P] Test with public and private repositories; verify server-side token takes precedence when both exist; verify user PAT works and is not logged

---

## Appendix: Task Dependencies

**Phases must complete in order**:

- Phase 1 → Phase 2 (all setup required before core libraries can be tested)
- Phase 2 → Phases 3, 4, 5 (foundational utilities block all user stories)
- Phase 3 → Phase 4 (tree must exist before document reading makes sense)
- Phase 4 → Phase 5 (document features optional for complex trees)
- Phases 3, 4, 5 → Phase 6 (polish completes all stories)

**Within Phase 3 (Story 1) — Parallel groups**:

- T012–T018 (types, URL parser, GitHub API, plugins) can all run in parallel with test files (T020–T021).
- T022–T024 (landing page, layout, form) can run in parallel with T025–T031 (viewer page, tree API, tree component).

**Within Phase 4 (Story 2) — Parallel groups**:

- T033–T034 (content route, markdown processor) can run in parallel with T035–T040 (doc viewer component, tree updates, plugin finalizations).

---

## Summary

- **Total tasks**: 62
- **Phase 1 (Setup)**: 11 tasks
- **Phase 2 (Foundational)**: 10 tasks
- **Phase 3 (User Story 1, P1 MVP)**: 11 tasks
- **Phase 4 (User Story 2, P2)**: 9 tasks
- **Phase 5 (User Story 3, P3)**: 7 tasks
- **Phase 6 (Polish & Cross-Cutting)**: 14 tasks

**MVP scope (Phase 1 + 2 + 3)**: 32 tasks — delivers fully functional URL entry and tree navigation.  
**Production-ready (Phases 1–4)**: 41 tasks — adds document reading and rendering.  
**Full feature (Phases 1–6)**: 62 tasks — adds nested structure polish and all production concerns.

---

## Update Log

- 2026-04-23: Ran unit tests locally — Vitest reports all defined unit tests passing and watch mode active. Updated URL parser and `UrlForm` to support blob URLs (file path navigation). Verified `/api/github/content` returns rendered HTML for `tonsky/FiraCode/README.md`.
- 2026-04-23 (Phase 6): Replaced ad-hoc `globalThis.cacheLife` shim in `lib/github/api.ts` with proper `import { cacheLife } from 'next/cache'` invoked inside each `"use cache"`-scoped function, guarded for unit-test runtime (T053). Confirmed `error.tsx` already maps `RATE_LIMITED` with retry guidance (T052). Confirmed Route Handlers validate `owner`, `repo`, `path` and reject oversized payloads with 400 (T054). Confirmed `app/not-found.tsx` and `app/error.tsx` global fallbacks exist (T055). Added `public/favicon.svg` and `public/manifest.json` (already linked from `app/layout.tsx`) (T058). All 8 unit tests passing.

**Suggested first deployment checkpoint**: After Phase 3 (T001–T031 complete). At this point, users can enter a GitHub URL and explore the file tree — a complete MVP.
