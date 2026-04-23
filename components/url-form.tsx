'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { parseGitHubUrl } from '../lib/github/url-parser';

export default function UrlForm() {
  const [value, setValue] = useState('');
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const parsed = parseGitHubUrl(value);
      const owner = parsed.owner;
      const repo = parsed.repo;
      const root = parsed.rootPath || '';
      // If URL pointed to a file (blob), navigate directly to that file path
      if (parsed.filePath) {
        const pathSegments = parsed.filePath
          .split('/')
          .map(encodeURIComponent)
          .join('/');
        const refQuery = parsed.ref
          ? `&ref=${encodeURIComponent(parsed.ref)}`
          : '';
        const rootQuery = root ? `?root=${encodeURIComponent(root)}` : '?root=';
        router.push(
          `/view/${owner}/${repo}/${pathSegments}${rootQuery}${refQuery}`,
        );
        return;
      }
      // navigate to viewer root (no specific file selected)
      router.push(`/view/${owner}/${repo}/?root=${encodeURIComponent(root)}`);
    } catch (err: unknown) {
      const msg =
        (err instanceof Error && err.message) ||
        'Please enter a valid GitHub URL (https://github.com/owner/repo/tree/branch/path)';
      alert(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-center">
      <input
        aria-label="GitHub URL"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="https://github.com/owner/repo/tree/main/docs"
        className="border rounded px-3 py-2 flex-1"
      />
      <button className="bg-slate-800 text-white px-4 py-2 rounded">
        Explore
      </button>
    </form>
  );
}
