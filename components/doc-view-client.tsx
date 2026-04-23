'use client';
import { useEffect, useState } from 'react';
import DocTree from './doc-tree';
import DocViewer from './doc-viewer';
import PatDialog from './pat-dialog';
import type { FileTreeNode } from '@/lib/types';

interface TreeResponse {
  nodes: FileTreeNode[];
  ref?: string | null;
  truncated?: boolean;
}

interface ApiErrorBody {
  code?: string;
  error?: string;
  message?: string;
}

export default function DocViewClient({
  owner,
  repo,
  root,
  refProp,
  initialError,
  selectedPath,
}: {
  owner: string;
  repo: string;
  root?: string;
  refProp?: string | null;
  initialError?: { code?: string; message?: string } | null;
  selectedPath?: string | null;
}) {
  const [patOpen, setPatOpen] = useState(
    () => initialError?.code === 'ACCESS_DENIED',
  );
  const [tree, setTree] = useState<TreeResponse>({ nodes: [] });
  const [rendered, setRendered] = useState('<div />');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError?.message || null,
  );

  useEffect(() => {
    // Attempt load without PAT first (server token may already be present).
    fetchTreeAndContent(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchTreeAndContent(token: string | null) {
    setLoading(true);
    setError(null);
    try {
      const treeRes = await fetch('/api/github/tree', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-github-token': token } : {}),
        },
        body: JSON.stringify({
          owner,
          repo,
          rootPath: root || '',
          ref: refProp || null,
        }),
      });

      if (!treeRes.ok) {
        const body: ApiErrorBody = await treeRes
          .json()
          .catch(() => ({}) as ApiErrorBody);
        if (body?.code === 'ACCESS_DENIED') {
          setError(body.error || 'Access denied');
          setPatOpen(true);
          setLoading(false);
          return;
        }
        if (body?.code === 'RATE_LIMITED') {
          setError('Rate limited: try again later');
          setLoading(false);
          return;
        }
        throw new Error(body?.error || 'Failed to fetch tree');
      }

      const treeBody: TreeResponse = await treeRes.json();
      setTree(treeBody);

      // select path or first file
      const initial =
        selectedPath ||
        treeBody.nodes?.find((n) => n.type === 'file')?.path ||
        null;
      if (initial) {
        const contentRes = await fetch('/api/github/content', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'x-github-token': token } : {}),
          },
          body: JSON.stringify({
            owner,
            repo,
            path: initial,
            ref: refProp || null,
          }),
        });

        if (!contentRes.ok) {
          const body: ApiErrorBody = await contentRes
            .json()
            .catch(() => ({}) as ApiErrorBody);
          if (body?.code === 'ACCESS_DENIED') {
            setError(body.error || 'Access denied');
            setPatOpen(true);
            setLoading(false);
            return;
          }
          throw new Error(body?.error || 'Failed to fetch content');
        }
        const contentBody: { content?: string; renderedHtml?: string } =
          await contentRes.json();
        // If server returned processed HTML, use it; otherwise fall back to escaped markdown
        if (contentBody?.renderedHtml) {
          setRendered(contentBody.renderedHtml);
        } else {
          setRendered(`<pre>${escapeHtml(contentBody.content || '')}</pre>`);
        }
      }

      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  }

  function escapeHtml(s: string) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  return (
    <div>
      <PatDialog
        open={patOpen}
        onClose={() => setPatOpen(false)}
        onSubmit={(value) => {
          setPatOpen(false);
          fetchTreeAndContent(value);
        }}
      />

      {error ? <div className="text-sm text-red-600 mb-2">{error}</div> : null}

      <div className="flex">
        <aside className="w-80">
          <DocTree
            nodes={tree.nodes || []}
            owner={owner}
            repo={repo}
            root={root}
            refProp={refProp}
            selectedPath={selectedPath}
          />
        </aside>
        <main className="flex-1 p-4">
          {loading ? (
            <div>Loading...</div>
          ) : (
            <DocViewer renderedHtml={rendered} />
          )}
        </main>
      </div>
    </div>
  );
}
