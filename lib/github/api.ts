import { FileTreeNode, ApiErrorException } from "../types";
import { cacheLife } from "next/cache";

type GitTreeObject = { path: string; mode: string; type: "blob" | "tree"; sha: string; size?: number; url?: string };

async function ghFetch(path: string, token?: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com${path}`, { headers });
  // Detect rate limiting and surface a structured error for callers
  const remaining = res.headers && typeof res.headers.get === 'function' ? res.headers.get('x-ratelimit-remaining') : null;
  if (res.status === 429 || (res.status === 403 && remaining === '0')) {
    const reset = res.headers && typeof res.headers.get === 'function' ? res.headers.get('x-ratelimit-reset') : null;
    const resetAt = reset ? parseInt(reset, 10) : undefined;
    throw new ApiErrorException('RATE_LIMITED', 'GitHub API rate limit exceeded', res.status, resetAt);
  }

  return res;
}

async function resolveRef(owner: string, repo: string, ref?: string | null, token?: string) {
  if (ref) return ref;
  const res = await ghFetch(`/repos/${owner}/${repo}`, token);
  if (!res.ok) {
    if (res.status === 404) throw new ApiErrorException("NOT_FOUND", "Repository not found", 404);
    throw new ApiErrorException("UNEXPECTED", `GitHub repo lookup failed: ${res.status}`, res.status);
  }
  const data = await res.json();
  return data.default_branch as string;
}

export async function fetchTree(owner: string, repo: string, rootPath = "", ref?: string | null, token?: string) {
  "use cache";
  // Cache GitHub tree responses for a short period (shared cache).
  // Guarded so unit tests (running outside Next.js cacheComponents runtime) don't fail.
  try { cacheLife("minutes"); } catch {}
  const resolvedRef = await resolveRef(owner, repo, ref, token);
  const res = await ghFetch(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(resolvedRef)}?recursive=1`, token);
  if (!res.ok) {
    if (res.status === 404) throw new ApiErrorException("NOT_FOUND", "Tree not found", 404);
    if (res.status === 403) throw new ApiErrorException("ACCESS_DENIED", "Access denied", 403);
    throw new ApiErrorException("UNEXPECTED", `GitHub tree fetch failed: ${res.status}`, res.status);
  }
  const data = await res.json();
  if (data.truncated) throw new ApiErrorException("TREE_TOO_LARGE", "Repository tree too large", 422);

  const objects: GitTreeObject[] = data.tree || [];

  // Filter only blobs with .md and include necessary directories
  const mdPaths = objects.filter((o) => o.type === "blob" && /\.md$/i.test(o.path)).map((o) => o.path);
  if (mdPaths.length === 0) throw new ApiErrorException("NO_MARKDOWN_FILES", "No markdown files found", 404);

  const normalizedRoot = rootPath.replace(/^\/+|\/+$/g, "");

  // Build a map of directories to children
  const nodesByPath = new Map<string, FileTreeNode>();

  function ensureDir(path: string) {
    if (!nodesByPath.has(path)) {
      const name = path === "" ? "" : path.split("/").pop() || path;
      nodesByPath.set(path, { name, path, type: "directory", depth: path === "" ? 0 : path.split("/").filter(Boolean).length, children: [] });
    }
    return nodesByPath.get(path)!;
  }

  // Ensure root exists
  ensureDir(normalizedRoot);

  for (const p of mdPaths) {
    if (normalizedRoot && !p.startsWith(normalizedRoot + "/") && p !== normalizedRoot) continue;
    const rel = normalizedRoot ? p.replace(normalizedRoot + "/", "") : p;
    const parts = rel.split("/");
    // Build directory chain (ensure each ancestor directory node exists in the map)
    let acc = normalizedRoot;
    for (let i = 0; i < parts.length - 1; i++) {
      const segment = parts[i];
      acc = acc ? acc + "/" + segment : segment;
      ensureDir(acc);
    }
    // file node
    const filePath = p;
    const fileName = filePath.split("/").pop()!;
    // parent dir path
    const parent = filePath.split("/").slice(0, -1).join("/");
    const parentNode = ensureDir(parent);
    parentNode.children!.push({ name: fileName, path: filePath, type: "file", depth: parentNode.depth + 1 });
  }

  // Convert nodesByPath to hierarchical structure starting at normalizedRoot
  function sortChildren(node: FileTreeNode) {
    if (!node.children) return;
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });
    for (const c of node.children) sortChildren(c);
  }

  // Attach directories to their parents
  const allDirs = Array.from(nodesByPath.values()).filter((n) => n.type === "directory");
  const rootNode = nodesByPath.get(normalizedRoot) as FileTreeNode;
  for (const dir of allDirs) {
    if (dir.path === normalizedRoot) continue;
    const parentPath = dir.path.split("/").slice(0, -1).join("/");
    const parent = nodesByPath.get(parentPath) || rootNode;
    parent.children = parent.children || [];
    // avoid duplicates
    if (!parent.children.find((c) => c.path === dir.path)) parent.children.push(dir);
  }

  sortChildren(rootNode);

  return { nodes: rootNode.children || [], ref: resolvedRef, truncated: false };
}

export async function fetchContent(owner: string, repo: string, path: string, ref?: string | null, token?: string) {
  "use cache";
  // Cache GitHub file content responses for a short period (shared cache).
  // Guarded so unit tests (running outside Next.js cacheComponents runtime) don't fail.
  try { cacheLife("minutes"); } catch {}
  const resolvedRef = await resolveRef(owner, repo, ref, token);
  const res = await ghFetch(`/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${encodeURIComponent(resolvedRef)}`, token);
  if (!res.ok) {
    if (res.status === 404) throw new ApiErrorException("NOT_FOUND", "Content not found", 404);
    if (res.status === 403) throw new ApiErrorException("ACCESS_DENIED", "Access denied", 403);
    throw new ApiErrorException("UNEXPECTED", `GitHub content fetch failed: ${res.status}`, res.status);
  }
  const data = await res.json();
  // GitHub content API returns { content: base64, encoding, sha }
  const content = data.content ? Buffer.from(data.content, "base64").toString("utf8") : "";
  return { content, sha: data.sha, path };
}
