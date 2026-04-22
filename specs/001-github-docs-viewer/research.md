# Research: GitHub Docs Viewer

**Phase 0 research output for `specs/001-github-docs-viewer/`**
**Date**: 2026-04-21

---

## 1. GitHub API Access: Native `fetch` vs. `@octokit/rest`

**Decision**: Use native `fetch` with typed TypeScript interfaces.

**Rationale**:

- The two required endpoints are `GET /repos/{owner}/{repo}/git/trees/{sha}?recursive=1` (full recursive tree) and `GET /repos/{owner}/{repo}/contents/{path}` (file content). Native `fetch` handles both trivially.
- `@octokit/rest` adds ~40 KB gzip to the server bundle, increasing cold-start latency on Vercel/serverless with no meaningful DX benefit for two-endpoint use.
- TypeScript safety is achieved with two small `interface` declarations (`GitTreeResponse`, `GitContentResponse`) — no runtime library needed.
- Token injection is one conditional header spread: `{ ...(token && { Authorization: \`Bearer ${token}\` }) }`.
- Rate-limit headers (`X-RateLimit-Remaining`, `Retry-After`) are read identically from native `Response.headers` — no Octokit wrapper needed.
- Octokit provides no helper for recursive tree traversal; that logic is identical either way.

**Alternatives considered**:

- `@octokit/rest` — adds dependency weight and initialization overhead for a two-endpoint use case; provides value in multi-endpoint scenarios (PRs, issues, workflows) not relevant here.
- GitHub GraphQL API — over-engineered; REST tree + contents endpoints are a direct fit.

---

## 2. Markdown Parsing Pipeline

**Decision**: `unified` + `remark-parse` + `remark-gfm` + `remark-rehype` + `rehype-pretty-code` (Shiki) + `rehype-sanitize` + `rehype-stringify` + two custom rehype plugins.

**Rationale**:

- The remark/rehype ecosystem provides an AST at every stage, enabling clean plugin-based URL rewriting (relative links → in-app navigation; relative images → GitHub raw CDN). String-manipulation approaches (marked, markdown-it) are fragile alternatives.
- `rehype-sanitize` is purpose-built for XSS prevention in rehype pipelines. It uses an allowlist schema and is independently maintained — no `dangerouslySetInnerHTML` risk when paired with it.
- `remark-gfm` adds tables, strikethrough, task lists, and autolinks (full CommonMark + GFM requirement from FR-006).
- `rehype-pretty-code` wraps Shiki and integrates directly as a rehype plugin; Shiki uses VS Code TextMate grammars, produces semantic HTML with no runtime DOM dependency — ideal for React Server Components.
- All parsing and rendering is server-side. Zero markdown parser shipped to the browser.

**Pipeline order** (important — sanitization always last before stringify):

```
remark-parse
  → remark-gfm
  → [custom remark plugin: rewrite-internal-links]
  → remark-rehype (allowDangerousHtml: false)
  → rehype-pretty-code (Shiki)
  → [custom rehype plugin: rewrite-image-urls]
  → rehype-sanitize (strict allowlist schema)
  → rehype-stringify
```

**Alternatives considered**:

- `marked` v9 — 6 KB lighter but requires post-processing HTML strings for link/image rewriting (regex-based, fragile) and lacks direct Shiki integration.
- `markdown-it` — good extensibility but unintuitive plugin ordering, weaker TypeScript types.
- `rehype-highlight` (Prism.js) — requires DOM for language detection; less elegant on server; VS Code grammar support weaker.

---

## 3. Syntax Highlighting

**Decision**: Shiki via `rehype-pretty-code`.

**Rationale**:

- Server-side only — no client runtime. Outputs pure HTML with class-based highlighting compatible with any CSS.
- VS Code TextMate grammars: supports every language developers expect in documentation code blocks.
- Zero client bundle impact: the grammar files are loaded server-side at render time.
- `rehype-pretty-code` wraps Shiki as a drop-in rehype plugin, fitting the pipeline above.

**Alternatives considered**:

- Prism.js — client-side paradigm; needs workarounds for SSR; grammar ecosystem smaller.
- `highlight.js` — similar SSR friction; no native AST integration with rehype.

---

## 4. Testing Framework

**Decision**: Vitest.

**Rationale**:

- ESM-native: remark, rehype, and unified are ESM-only packages. Vitest handles ESM without configuration transforms. Jest requires explicit `isEsmProject` detection and additional SWC config.
- Our tests are pure-function unit tests (markdown pipeline, GitHub fetch utilities) — no component rendering, no Next.js router mocking required. Vitest's lightweight setup matches the scope.
- Jest's `next/jest` helper configures webpack-style mocking and CSS module transforms that are unnecessary overhead for utility-only tests.
- Vitest is Jest API-compatible (`describe`, `it`, `expect`, `vi.mock`) — zero learning curve.

**Setup**:

```bash
npm install -D vitest @vitest/coverage-v8
```

`vitest.config.ts` minimal config: set `environment: 'node'` (no JSDOM needed for pure function tests).

**Alternatives considered**:

- Jest — mature but ESM friction and unnecessary setup complexity for this test scope.
- Node.js native test runner — insufficient TypeScript and coverage support.

---

## 5. shadcn/ui + Tailwind v4

**Decision**: shadcn/ui is production-stable with Tailwind v4. Use `npx shadcn@latest init`.

**Rationale**:

- Officially supported since February 2025, tested against React 19 and Tailwind v4.
- Tailwind v4 eliminates `tailwind.config.ts`; configuration is done via `@theme` directives in CSS. shadcn CLI auto-detects this.
- CSS variables for theming remain the default (OKLCH color space replaces HSL — better contrast ratios, same visual output).
- `tw-animate-css` replaces `tailwindcss-animate`; new projects get this automatically.
- Components relevant to this project: `ScrollArea` (doc content panel), `ResizablePanel` (sidebar/content split), `Input` (URL form), `Button`, `Tooltip`, `Separator`, `Badge` (directory/file labels).

**Breaking changes to be aware of**:

- `forwardRef` wrappers removed from components (positive change — simpler composition).
- Default style is now `new-york` (richer defaults for a minimal-design app).
- No `tailwind.config.ts` path needed in `components.json`.

**Alternatives considered**:

- Radix UI primitives only (no shadcn) — more work, no advantage for this use case.
- Headless UI — less component variety; shadcn is preferred for the Notion-like UX target.

---

## 6. Next.js 16 API Patterns (Critical Findings)

**Caching**: Next.js 16 introduces the `use cache` directive (requires `cacheComponents: true` in `next.config.ts`). Apply `'use cache'` + `cacheLife('minutes')` to GitHub API fetch functions. This replaces the old `fetch({ next: { revalidate } })` pattern.

**CSP**: `proxy.ts` (top-level, not `middleware.ts`) handles request interception. CSP headers with nonce generation go here. The nonce is passed via `x-nonce` request header to Server Components.

**Instant navigation**: Export `export const unstable_instant = { prefetch: 'static' }` from dynamic document pages to ensure the sidebar tree links navigate instantly.

**Server Components + runtime data**: Since the GitHub URL is entered at runtime, document pages use dynamic server rendering (not build-time pre-rendering). The `use cache` directive on fetch functions still caches responses between users who view the same repo.

**Route Handlers**: Used as a secure proxy for user-supplied PAT requests — client sends token as a request header; Route Handler injects it into GitHub API call; token never persisted server-side.

**`params` is now a Promise**: In Next.js 16, page `params` and `searchParams` are `Promise<{...}>` objects. Always `await params` before accessing properties.

---

## 7. URL Structure Decision

**Decision**: `/view/[owner]/[repo]/[...path]` with `?ref={branch}` and `?root={rootPath}` query params.

**Rationale**:

- Clean, human-readable URLs that reflect the content hierarchy (Notion/Obsidian-like).
- `root` query param stores the directory root the user originally entered (e.g., `docs`) so the tree always scopes to the correct subtree.
- `ref` query param is omitted when using the default branch; present for non-default branches.
- Bookmarkable by construction: the URL fully describes which document is being viewed.

**Example URLs**:

- `/view/microsoft/vscode/docs/api/index.md?root=docs` — viewing `docs/api/index.md` in microsoft/vscode
- `/view/facebook/react/README.md?root=` — viewing root README
