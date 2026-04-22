# Data Model: GitHub Docs Viewer

**Phase 1 design output for `specs/001-github-docs-viewer/`**
**Date**: 2026-04-21

---

## Entities

### 1. `RepoSource`

Represents a parsed GitHub repository URL entered by the user. Derived from the raw URL; never stored persistently.

```ts
interface RepoSource {
  /** The raw GitHub URL the user entered. */
  rawUrl: string;
  /** GitHub repository owner (user or org). e.g. "microsoft" */
  owner: string;
  /** Repository name. e.g. "vscode" */
  repo: string;
  /** Branch or commit SHA. Defaults to the repository's default branch when absent. */
  ref: string | null;
  /**
   * Root directory path within the repository that the user pointed to.
   * Empty string means repository root.
   * e.g. "docs" | "packages/core/docs"
   */
  rootPath: string;
}
```

**Parsing rules**:

- Input: `https://github.com/owner/repo/tree/branch/path/to/dir`
- `owner` ← path segment 1
- `repo` ← path segment 2
- `ref` ← path segment 4 (if segment 3 === "tree"), else `null`
- `rootPath` ← remaining path segments joined, or `""` if none

**Validation rules**:

- Host MUST be exactly `github.com` — reject any other host.
- `owner` and `repo` MUST match `^[a-zA-Z0-9_.-]+$`.
- If the GitHub URL points to a file (contains a blob segment), the `rootPath` is set to the file's parent directory and the user is notified.
- `rootPath` depth MUST NOT exceed 10 levels (anti-abuse limit).

---

### 2. `FileTreeNode`

A single node in the hierarchical file tree. Directories contain children; files are leaf nodes.

```ts
type FileTreeNodeType = 'file' | 'directory';

interface FileTreeNode {
  /** Display name of the file or directory. e.g. "getting-started.md" or "guides" */
  name: string;
  /**
   * Full path relative to repository root (not rootPath).
   * e.g. "docs/guides/getting-started.md"
   */
  path: string;
  type: FileTreeNodeType;
  /** Depth relative to the rootPath (rootPath itself is depth 0). */
  depth: number;
  /**
   * Child nodes — populated only for `type === 'directory'`.
   * Sorted: directories first (alpha), then files (alpha).
   */
  children: FileTreeNode[];
}
```

**Derivation**:

- Sourced from the GitHub Git Trees API: `GET /repos/{owner}/{repo}/git/trees/{ref}?recursive=1`.
- Only nodes with `path` prefixed by `rootPath` are included.
- Only nodes with `type === 'blob'` and name ending in `.md` (case-insensitive) are included as `file` nodes.
- All `tree` nodes on the path between `rootPath` and any included `.md` file are included as `directory` nodes (even if they contain no direct `.md` files — they may contain subdirectories that do).
- Truncated responses (`truncated: true`) trigger a 422-equivalent error: "Repository contains too many files. Ensure the root path points to a subdirectory."

**Sort order**:

- At each level: directories sorted alphabetically, then files sorted alphabetically.
- Case-insensitive alpha sort.

---

### 3. `Document`

A single markdown file being viewed. Produced server-side; the client receives only rendered HTML.

```ts
interface Document {
  /** Full path relative to repository root. e.g. "docs/guides/getting-started.md" */
  path: string;
  /**
   * Inferred display title:
   * 1. First H1 heading text found in the markdown, OR
   * 2. Filename without extension, with hyphens and underscores replaced by spaces.
   */
  title: string;
  /**
   * Sanitized HTML string produced by the remark/rehype pipeline.
   * Safe for use with `dangerouslySetInnerHTML` — all HTML has been
   * processed through rehype-sanitize with a strict allowlist.
   */
  renderedHtml: string;
  /** SHA hash of the file blob at time of fetch (from GitHub API response). */
  sha: string;
}
```

**Production rules**:

- Raw markdown content is fetched from `GET /repos/{owner}/{repo}/contents/{path}?ref={ref}`.
- GitHub returns content as base64-encoded string; decoded server-side before pipeline.
- Rendering pipeline: `remark-parse → remark-gfm → rewrite-internal-links → remark-rehype → rehype-pretty-code → rewrite-image-urls → rehype-sanitize → rehype-stringify`.
- `rewrite-internal-links` transforms relative `.md` links to `/view/{owner}/{repo}/{newPath}?root={rootPath}&ref={ref}`.
- `rewrite-image-urls` transforms relative image paths to `https://raw.githubusercontent.com/{owner}/{repo}/{ref}/{imagePath}`.
- `rehype-sanitize` schema: standard HTML allowlist — permits headings, paragraphs, lists, tables, code (`<pre>`, `<code>`), images (`<img>` with `src`, `alt`, `title` only), links (`<a>` with `href` limited to safe protocols: `http:`, `https:`, `mailto:`, in-app `/view/` paths), blockquotes, `<strong>`, `<em>`, `<del>`, `<hr>`, `<br>`. Strips all `on*` attributes, `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`.

---

### 4. `ApiError`

Standardised error type returned from GitHub API utilities. Never exposed to the client as-is — mapped to user-friendly messages.

```ts
type ApiErrorCode =
  | 'INVALID_URL' // Input does not match github.com URL pattern
  | 'NOT_GITHUB_URL' // Host is not github.com
  | 'NOT_FOUND' // GitHub API 404
  | 'ACCESS_DENIED' // GitHub API 403 (no token or token lacks permission)
  | 'RATE_LIMITED' // GitHub API 403/429 with rate-limit headers
  | 'NO_MARKDOWN_FILES' // Tree fetch succeeded but zero .md files found
  | 'TREE_TOO_LARGE' // GitHub returned truncated: true
  | 'NETWORK_ERROR' // fetch() threw (DNS, TLS, timeout)
  | 'UNEXPECTED'; // Any other non-200 response

interface ApiError {
  code: ApiErrorCode;
  /** Developer-facing message (not shown to user). */
  message: string;
  /** HTTP status from GitHub, if available. */
  status?: number;
  /** Populated for RATE_LIMITED: Unix timestamp when limit resets. */
  rateLimitResetAt?: number;
}
```

---

## State Transitions

### URL Submission → Doc View

```
[Landing page — idle]
  → user submits URL
  → [Validating] (URL parsing, format check)
  → if invalid → [Error: INVALID_URL | NOT_GITHUB_URL]
  → if valid → navigate to /view/[owner]/[repo]/[...path]?root=&ref=
  → [Loading tree] (server-side: GitHub tree API call)
  → if API error → [Error: NOT_FOUND | ACCESS_DENIED | RATE_LIMITED | NO_MARKDOWN_FILES | TREE_TOO_LARGE]
  → if ACCESS_DENIED and no token → [PAT prompt] → user supplies token → retry
  → if success → [Doc view: tree rendered, first .md file loaded]
```

### File Selection → Document Render

```
[Doc view — tree visible]
  → user clicks file node
  → navigate to /view/[owner]/[repo]/[...filePath]?root=&ref=
  → [Loading document] (server-side: GitHub contents API call + markdown pipeline)
  → [Document rendered]
```

---

## Cache Strategy

| Data                                    | Directive                              | Duration        | Scope                     |
| --------------------------------------- | -------------------------------------- | --------------- | ------------------------- |
| File tree (`GitTreeResponse`)           | `'use cache'` + `cacheLife('minutes')` | 5 min           | Per `owner/repo/ref`      |
| File content (`GitContentResponse`)     | `'use cache'` + `cacheLife('minutes')` | 5 min           | Per `owner/repo/path/ref` |
| Rendered HTML (`Document.renderedHtml`) | Derived from cached content            | Same as content | Per `owner/repo/path/ref` |

User-supplied PAT requests bypass the shared cache and are not cached (PAT is per-user runtime state).
