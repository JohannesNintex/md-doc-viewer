import { describe, it, expect } from 'vitest';
import { parseGitHubUrl } from './url-parser';

describe('parseGitHubUrl', () => {
  it('parses repo root URL', () => {
    const r = parseGitHubUrl('https://github.com/microsoft/vscode');
    expect(r.owner).toBe('microsoft');
    expect(r.repo).toBe('vscode');
    expect(r.rootPath).toBe('');
    expect(r.ref).toBe(null);
  });

  it('parses tree URL with path and ref', () => {
    const r = parseGitHubUrl('https://github.com/owner/repo/tree/main/docs/guides');
    expect(r.owner).toBe('owner');
    expect(r.repo).toBe('repo');
    expect(r.ref).toBe('main');
    expect(r.rootPath).toBe('docs/guides');
  });

  it('parses blob (file) URL and returns parent dir', () => {
    const r = parseGitHubUrl('https://github.com/owner/repo/blob/main/docs/README.md');
    expect(r.rootPath).toBe('docs');
    expect(r.ref).toBe('main');
  });

  it('throws for non-github host', () => {
    expect(() => parseGitHubUrl('https://gitlab.com/owner/repo')).toThrow();
  });
});
