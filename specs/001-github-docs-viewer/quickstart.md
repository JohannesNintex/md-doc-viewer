# Quickstart: GitHub Docs Viewer

**Last updated**: 2026-04-21

---

## Prerequisites

| Requirement | Version            |
| ----------- | ------------------ |
| Node.js     | 20 LTS or later    |
| npm         | 10+                |
| Git         | any recent version |

---

## 1. Install dependencies

```bash
npm install
```

---

## 2. Configure environment variables

Copy the example file and fill in the values:

```bash
cp .env.example .env.local
```

**.env.example** contains:

```env
# Optional: GitHub Personal Access Token for accessing private repositories at deploy time.
# If set, this token is used for all GitHub API requests (tenant/internal deployment mode).
# If absent, users can supply their own token via the UI.
# Required scopes: repo:read (for private repos) — or leave blank for public-only access.
GITHUB_TOKEN=

# Optional: Rate limit buffer (milliseconds). Requests within this window of the
# rate limit reset time will surface a rate-limit warning to the user.
# Default: 60000 (1 minute)
GITHUB_RATE_LIMIT_BUFFER_MS=
```

> **Security**: Never commit `.env.local` to source control. It is listed in `.gitignore` by default.

---

## 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 4. Run tests

```bash
npm test
```

Runs the Vitest unit test suite. Tests cover:

- `lib/github/api.test.ts` — URL parsing, error handling, tree filtering
- `lib/markdown/processor.test.ts` — XSS sanitization, link rewriting, image URL rewriting

Watch mode:

```bash
npm run test:watch
```

---

## 5. Lint and type-check

```bash
npm run lint      # ESLint — must exit zero errors and zero warnings
npm run typecheck # tsc --noEmit
```

---

## 6. Build for production

```bash
npm run build
npm start
```

---

## 7. shadcn/ui component installation

When adding new shadcn components during development:

```bash
npx shadcn@latest add <component-name>
# e.g.:
npx shadcn@latest add button input scroll-area tooltip separator resizable
```

Components are added to `components/ui/` and are owned by the project (not node_modules).

---

## 8. Using the application

1. Open the application in a browser.
2. Enter a GitHub URL pointing to a directory that contains markdown files, for example:
   - `https://github.com/facebook/react/tree/main/packages/react-dom` (public repo)
   - `https://github.com/your-org/private-repo/tree/main/docs` (private repo — you will be prompted for a PAT)
3. Press **Enter** or click **Explore**.
4. The sidebar shows the file tree. Click any file to read it.
5. The URL updates as you navigate — bookmark or share at any point.

---

## 9. Deploying to production

The application is a standard Next.js app and deploys to any platform that supports Node.js 20+.

**Vercel** (recommended):

```bash
vercel deploy
```

Set `GITHUB_TOKEN` in the Vercel project environment variables if deploying as a private/internal tool.

**Self-hosted**:

```bash
npm run build
node .next/standalone/server.js
```

Set `GITHUB_TOKEN` via your process manager / container environment.

---

## 10. Troubleshooting

| Symptom                                | Likely cause                                      | Fix                                                                             |
| -------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| "Access denied" error on a public repo | GitHub rate limit reached                         | Wait for reset time shown in the error, or add `GITHUB_TOKEN` to increase limit |
| Images not loading in docs             | Image URLs are relative and repo ref is ambiguous | Ensure the GitHub URL includes the branch, e.g. `.../tree/main/docs`            |
| Tree shows no files                    | Root path does not contain any `.md` files        | Try pointing to a parent directory                                              |
| `TREE_TOO_LARGE` error                 | Repository has >100k git objects                  | Point the URL to a subdirectory instead of the repository root                  |
