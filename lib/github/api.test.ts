import { describe, it, expect, vi } from 'vitest';
import { fetchContent } from './api';

describe('fetchContent', () => {
  it('decodes base64 content returned by GitHub', async () => {
    const fake = {
      ok: true,
      json: async () => ({ content: Buffer.from('# Hello').toString('base64'), sha: 'abc123' }),
    };
    const originalFetch = globalThis.fetch;
    // @ts-expect-error - assigning a partial fetch mock for the test
    globalThis.fetch = vi.fn(async () => fake);
    const res = await fetchContent('owner', 'repo', 'README.md', 'main');
    expect(res.content).toBe('# Hello');
    expect(res.sha).toBe('abc123');
    globalThis.fetch = originalFetch;
  });
});
