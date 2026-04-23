export type FileTreeNodeType = "file" | "directory";

export interface RepoSource {
  rawUrl: string;
  owner: string;
  repo: string;
  ref: string | null;
  rootPath: string; // '' means repo root
  /** If the original URL pointed to a file (blob), this is the file path relative to repo root. */
  filePath?: string | null;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: FileTreeNodeType;
  depth: number;
  children?: FileTreeNode[];
}

export type ApiErrorCode =
  | "INVALID_URL"
  | "NOT_GITHUB_URL"
  | "NOT_FOUND"
  | "ACCESS_DENIED"
  | "RATE_LIMITED"
  | "NO_MARKDOWN_FILES"
  | "TREE_TOO_LARGE"
  | "NETWORK_ERROR"
  | "UNEXPECTED";

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  status?: number;
  rateLimitResetAt?: number;
}

export class ApiErrorException extends Error implements ApiError {
  code: ApiErrorCode;
  status?: number;
  rateLimitResetAt?: number;

  constructor(code: ApiErrorCode, message: string, status?: number, rateLimitResetAt?: number) {
    super(message);
    this.code = code;
    this.status = status;
    this.rateLimitResetAt = rateLimitResetAt;
    Object.setPrototypeOf(this, ApiErrorException.prototype);
  }
}
