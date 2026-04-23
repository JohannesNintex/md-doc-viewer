import { RepoSource, ApiErrorException } from "../types";

const OWNER_RE = /^[a-zA-Z0-9_.-]+$/;

export function parseGitHubUrl(rawUrl: string): RepoSource {
  try {
    const u = new URL(rawUrl);
    if (u.hostname !== "github.com") {
      throw new ApiErrorException("NOT_GITHUB_URL", "Host is not github.com");
    }

    const parts = u.pathname.replace(/^\/+|\/+$/g, "").split("/");
    // Expect at least owner/repo
    if (parts.length < 2) {
      throw new ApiErrorException("INVALID_URL", "URL does not contain owner and repo");
    }

    const owner = parts[0];
    const repo = parts[1];
    if (!OWNER_RE.test(owner) || !OWNER_RE.test(repo)) {
      throw new ApiErrorException("INVALID_URL", "Owner or repo name invalid");
    }

    // Patterns: /owner/repo/tree/{ref}/{path...}
    let ref: string | null = null;
    let rootPath = "";
    let filePath: string | null = null;

    if (parts.length >= 3) {
      const segment = parts[2];
      if (segment === "tree" || segment === "blob") {
        if (parts.length >= 4) {
          ref = parts[3];
          const rest = parts.slice(4);
          rootPath = rest.join("/");
          // If blob (file) was provided, capture the file path and set rootPath to parent dir
          if (segment === "blob") {
            filePath = rootPath; // full file path relative to repo root
            const fileParts = rootPath.split("/");
            fileParts.pop();
            rootPath = fileParts.join("/");
          }
        }
      } else {
        // Could be owner/repo (repo root) or owner/repo/issues etc. Treat owner/repo as root
        rootPath = "";
      }
    }

    if (rootPath === undefined || rootPath === null) rootPath = "";
    // Enforce depth limit (10)
    if (rootPath.split("/").filter(Boolean).length > 10) {
      throw new ApiErrorException("INVALID_URL", "Root path depth exceeds limit");
    }

    return {
      rawUrl,
      owner,
      repo,
      ref,
      rootPath,
      filePath,
    };
  } catch (err) {
    if (err instanceof ApiErrorException) throw err;
    throw new ApiErrorException("INVALID_URL", "Unable to parse URL");
  }
}
