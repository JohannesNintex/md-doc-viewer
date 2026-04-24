# Contracts: GitHub Proxy Route Handler

**File**: `app/api/github/content/route.ts`  
**Purpose**: Secure server-side proxy that forwards GitHub API requests, injecting either the server-side environment token or a user-supplied PAT. Prevents token exposure to the client.

---

## `POST /api/github/content`

Fetches the raw content of a single file from the GitHub Contents API.

### Request

```ts
// Content-Type: application/json
interface ContentRequest {
  owner: string; // Repository owner. e.g. "microsoft"
  repo: string; // Repository name. e.g. "vscode"
  path: string; // File path relative to repo root. e.g. "docs/api/index.md"
  ref?: string; // Branch, tag, or commit SHA. Omit for default branch.
}
```

**Headers (optional)**:
| Header | Description |
|--------|-------------|
| `X-GitHub-Token` | User-supplied Personal Access Token for private repositories. In-memory only — never persisted by the server. |

### Response

**200 OK**

```ts
interface ContentResponse {
  content: string; // Raw markdown text (already base64-decoded server-side)
  sha: string; // Git blob SHA for cache keying
  path: string; // Echoed back for validation
}
```

**Error responses**

| Status | Body `error`    | When                                                               |
| ------ | --------------- | ------------------------------------------------------------------ |
| `400`  | `INVALID_INPUT` | Missing required fields or `owner`/`repo` fail format validation   |
| `403`  | `ACCESS_DENIED` | GitHub returned 403; no token or token lacks permission            |
| `404`  | `NOT_FOUND`     | File does not exist at given path/ref                              |
| `429`  | `RATE_LIMITED`  | GitHub rate limit exceeded; includes `retryAfter` (Unix timestamp) |
| `500`  | `UNEXPECTED`    | Any other failure                                                  |

```ts
interface ErrorResponse {
  error:
    | 'INVALID_INPUT'
    | 'ACCESS_DENIED'
    | 'NOT_FOUND'
    | 'RATE_LIMITED'
    | 'UNEXPECTED';
  message: string; // Safe to display to user
  retryAfter?: number; // Unix timestamp; only present for RATE_LIMITED
}
```

### Security constraints

- `X-GitHub-Token` value is NEVER logged, stored, or included in any response body.
- Only requests from the same origin are accepted (enforced via `Origin` / `Referer` check or `SameSite` cookie policy at CSP level).
- `owner` and `repo` are validated against `^[a-zA-Z0-9_.-]+$` before use.
- `path` is validated: no `..` segments, no absolute paths, max 500 characters.
- The handler reads `process.env.GITHUB_TOKEN` as the server-side fallback; the client-supplied token in `X-GitHub-Token` takes precedence when present.
- Response never echoes back the token or any part of it.

---

## `POST /api/github/tree`

Fetches the recursive file tree for a repository directory.

**File**: `app/api/github/tree/route.ts`

### Request

```ts
interface TreeRequest {
  owner: string;
  repo: string;
  rootPath: string; // Directory path to scope the tree to. "" = repository root.
  ref?: string;
}
```

**Headers**: Same `X-GitHub-Token` support as above.

### Response

**200 OK**

```ts
interface TreeResponse {
  nodes: FileTreeNode[]; // Full tree rooted at rootPath. See data-model.md for FileTreeNode.
  ref: string; // The resolved ref used (default branch name if ref was null)
  truncated: boolean; // true if GitHub truncated the response (>100k objects)
}
```

**Error responses**: Same error shape as ContentResponse above, plus:

| Status | Body `error`        | When                                                    |
| ------ | ------------------- | ------------------------------------------------------- |
| `422`  | `TREE_TOO_LARGE`    | GitHub returned `truncated: true`                       |
| `404`  | `NO_MARKDOWN_FILES` | Tree fetched successfully but contains zero `.md` files |

---

## Client-side contract (URL structure)

These are the URL patterns the client produces and consumes. Not an HTTP API — included here as the public interface of the application.

| Pattern                          | Description                                                         |
| -------------------------------- | ------------------------------------------------------------------- |
| `/`                              | Landing page — URL input form                                       |
| `/view/[owner]/[repo]/[...path]` | Document viewer. `path` is the full file path from repository root. |

**Query parameters on `/view/...`**:

| Param  | Required | Description                                                                 |
| ------ | -------- | --------------------------------------------------------------------------- |
| `root` | Yes      | The `rootPath` the user originally entered. Used to scope the sidebar tree. |
| `ref`  | No       | Branch/tag/SHA. Absent = default branch.                                    |

**Examples**:

```
/view/microsoft/vscode/docs/api/index.md?root=docs
/view/facebook/react/README.md?root=
/view/torvalds/linux/Documentation/process/1.Intro.rst?root=Documentation&ref=v6.7
```
