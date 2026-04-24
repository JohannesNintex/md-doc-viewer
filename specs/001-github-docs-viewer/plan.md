# Implementation Plan: GitHub Docs Viewer

**Branch**: `001-github-docs-viewer` | **Date**: 2026-04-21 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-github-docs-viewer/spec.md`

## Summary

Build a publicly accessible Next.js 16 web application that accepts a GitHub directory URL, validates it contains markdown files, renders a collapsible file tree in a sidebar, and displays selected markdown documents as clean, human-readable HTML. Supports both public and private repositories via dual-mode token strategy (server-side env var or user-supplied in-memory PAT). All GitHub API calls are server-side; markdown parsing is server-side via the remark/rehype pipeline with rehype-sanitize for XSS prevention.

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js 20 LTS  
**Primary Dependencies**: Next.js 16.2.4 (App Router), React 19, Tailwind CSS 4, shadcn/ui, unified + remark-parse + remark-gfm + remark-rehype + rehype-pretty-code (Shiki) + rehype-sanitize + rehype-stringify  
**Storage**: N/A — no database; GitHub REST API is the sole data source; Next.js `use cache` directive for server-side response caching  
**Testing**: Vitest (ESM-native unit tests only)  
**Target Platform**: Web — deployable to Vercel or any Node.js 20+ host; publicly accessible  
**Project Type**: web-application  
**Performance Goals**: URL-to-first-doc under 5 s (SC-001); LCP < 2.5 s; CLS < 0.1; INP < 200 ms  
**Constraints**: No markdown parser shipped to client; no tokens stored or logged; CSP via proxy.ts; `dangerouslySetInnerHTML` only after rehype-sanitize; Tailwind v4 (no tailwind.config.ts); params is `Promise<{...}>` in Next.js 16  
**Scale/Scope**: Up to 500 markdown files, 10 directory levels (SC-002); multi-user concurrent access via shared cache

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design — all gates pass._

| Principle         | Gate                                   | Status                                                                                                                    |
| ----------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| I. Security-First | GitHub API tokens never in client code | ✅ All API calls via Server Components or Route Handlers; user PAT via `X-GitHub-Token` header to Route Handler only      |
| I. Security-First | Markdown sanitized against XSS         | ✅ rehype-sanitize with strict allowlist; applied before rehype-stringify                                                 |
| I. Security-First | CSP headers configured                 | ✅ proxy.ts with nonce-based CSP; no `unsafe-inline`                                                                      |
| I. Security-First | API calls server-side only             | ✅ lib/github/api.ts runs on server; Route Handlers proxy PAT requests                                                    |
| II. Performance   | RSC-first; minimal client JS           | ✅ Tree data passed from Server Component to Client Component; document content renders in Server Component               |
| II. Performance   | Markdown parsed server-side            | ✅ remark/rehype pipeline in lib/markdown/processor.ts — never shipped to browser                                         |
| II. Performance   | ISR/caching on API responses           | ✅ `use cache` + `cacheLife('minutes')` on fetch functions                                                                |
| III. Clean Code   | TypeScript strict mode                 | ✅ tsconfig already has strict; `any` prohibition enforced                                                                |
| III. Clean Code   | No speculative abstractions            | ✅ No helper exists unless used 3+ times                                                                                  |
| III. Clean Code   | YAGNI — no unused dependencies         | ✅ Octokit rejected; native fetch chosen; only required packages added                                                    |
| IV. Web Standards | Semantic HTML + ARIA                   | ✅ shadcn/ui components are accessible by default; tree uses `role="tree"` / `role="treeitem"`                            |
| IV. Web Standards | Keyboard navigation                    | ✅ Required by FR-014; shadcn/ui keyboard-navigable by default                                                            |
| IV. Web Standards | Canonical + OG meta tags               | ✅ Configured in layout.tsx and page.tsx metadata exports                                                                 |
| V. Testing        | Tests only for critical paths          | ✅ Vitest unit tests: markdown pipeline (sanitization, link rewriting) + GitHub fetch utils (error codes, token handling) |

## Project Structure

### Documentation (this feature)

```text
specs/001-github-docs-viewer/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── github-proxy-api.md
└── tasks.md             # Phase 2 output (generated by /speckit.tasks)
```

### Source Code (repository root)

```text
app/
├── page.tsx                            # Landing page — URL input form (Server Component shell)
├── layout.tsx                          # Root layout — metadata, fonts, CSP nonce, Tailwind global styles
├── globals.css                         # Tailwind v4 @import + @theme + shadcn CSS variables
├── proxy.ts                            # CSP nonce generation; security headers (Next.js 16 convention)
├── view/
│   └── [owner]/
│       └── [repo]/
│           └── [...path]/
│               ├── page.tsx            # Doc viewer — Server Component; fetches tree + initial document
│               ├── loading.tsx         # Suspense fallback skeleton
│               └── error.tsx           # Error boundary — maps ApiError codes to user-friendly UI
└── api/
    └── github/
        ├── content/
        │   └── route.ts                # POST — proxy for file content with PAT support
        └── tree/
            └── route.ts                # POST — proxy for file tree with PAT support

lib/
├── github/
│   ├── api.ts                          # fetchTree(), fetchContent() — server-side GitHub fetch utilities
│   ├── url-parser.ts                   # parseGitHubUrl() → RepoSource | ApiError
│   └── api.test.ts                     # Vitest unit tests: URL parsing, error codes, tree filtering
├── markdown/
│   ├── processor.ts                    # processMarkdown() — full remark/rehype pipeline
│   ├── plugins/
│   │   ├── rewrite-links.ts            # remark plugin: relative .md links → /view/... paths
│   │   └── rewrite-images.ts          # rehype plugin: relative img src → raw.githubusercontent.com
│   └── processor.test.ts              # Vitest unit tests: XSS sanitization, link rewriting, image rewriting
└── types.ts                            # RepoSource, FileTreeNode, Document, ApiError (shared interfaces)

components/
├── url-form.tsx                        # 'use client' — URL input + optional PAT field + submit
├── doc-tree.tsx                        # 'use client' — collapsible tree with keyboard navigation
└── pat-dialog.tsx                      # 'use client' — modal PAT input triggered on ACCESS_DENIED

components/ui/                          # shadcn/ui components (generated by npx shadcn@latest add ...)
│                                       # Do not edit — re-generate to update

.env.example                            # Documents required/optional env vars (committed to source)
```

**Structure Decision**: Single Next.js project (web-application). No separate backend; Route Handlers serve as the secure API proxy layer. `lib/` contains all business logic with no React dependencies — fully unit-testable with Vitest. `components/` contains React components. App directory follows Next.js 16 App Router conventions (`proxy.ts` not `middleware.ts` for CSP).

## Key Implementation Decisions

### Data Flow Architecture

```
User enters URL
  → url-form.tsx (client) validates format client-side
  → navigate to /view/[owner]/[repo]/[...path]?root=&ref=
  → page.tsx (server) awaits params + searchParams (Promise in Next.js 16)
  → calls fetchTree() with 'use cache' (shared cache, 5 min)
  → calls fetchContent() with 'use cache' for initial file
  → processMarkdown() transforms raw markdown → sanitized HTML
  → passes tree nodes to <DocTree> (client component, interactive)
  → passes renderedHtml to <DocViewer> (server component, static HTML)
```

For private repositories (PAT flow):

```
User enters private repo URL → ACCESS_DENIED error
  → pat-dialog.tsx shown (client) → user enters PAT
  → PAT stored in React state (in-memory only, never persisted)
  → subsequent requests POST to /api/github/content + /api/github/tree
    with X-GitHub-Token header
  → Route Handler injects PAT into GitHub API call
  → Route Handler NEVER logs or stores the PAT
```

### Caching Strategy

`'use cache'` directive (requires `cacheComponents: true` in next.config.ts) applied to:

- `fetchTree(owner, repo, rootPath, ref)` — cached per unique arg combination, 5 min
- `fetchContent(owner, repo, path, ref)` — cached per unique arg combination, 5 min

PAT-authenticated Route Handler responses are NOT cached (per-user runtime state).

### URL Design

| Route                                                   | Example            |
| ------------------------------------------------------- | ------------------ |
| `/`                                                     | Landing page       |
| `/view/microsoft/vscode/docs/api/overview.md?root=docs` | Doc viewer         |
| `/view/facebook/react/README.md?root=`                  | Repo root README   |
| `/view/org/repo/docs/guide.md?root=docs&ref=v2.1`       | Non-default branch |

### Instant Navigation

Export `unstable_instant` from `app/view/[owner]/[repo]/[...path]/page.tsx` and wrap uncached content in `<Suspense>` to ensure instant client-side navigation between documents.

### CSS / Theming

Tailwind v4 — no `tailwind.config.ts`. Configuration via `@theme` directives in `app/globals.css`. shadcn/ui uses OKLCH CSS variables for theming. The `new-york` style variant is used for the minimal, clean aesthetic matching the Notion/Obsidian UX target.

## Complexity Tracking

No constitution violations. All complexity is justified by direct functional requirements.
