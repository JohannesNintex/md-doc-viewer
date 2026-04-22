import { describe, it, expect } from 'vitest';
import { processMarkdown } from './processor';

describe('processMarkdown', () => {
  it('rewrites relative .md links to in-app /view paths', async () => {
    const md = '[Readme](README.md)';
    const html = await processMarkdown(md, { owner: 'owner', repo: 'repo', rootPath: 'docs', ref: 'main' });
    expect(html).toContain('/view/owner/repo/README.md?root=docs');
  });

  it('rewrites relative image src to raw.githubusercontent', async () => {
    const md = '![alt](./images/logo.png)';
    const html = await processMarkdown(md, { owner: 'owner', repo: 'repo', rootPath: 'docs', ref: 'main' });
    expect(html).toContain('https://raw.githubusercontent.com/owner/repo/main/images/logo.png');
  });

  it('sanitizes script tags', async () => {
    const md = '<script>alert(1)</script>\n# Title';
    const html = await processMarkdown(md, { owner: 'o', repo: 'r', rootPath: '', ref: 'main' });
    expect(html).not.toContain('<script>');
    expect(html).toContain('<h1');
  });
});
