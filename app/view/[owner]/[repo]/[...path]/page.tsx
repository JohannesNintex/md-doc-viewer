import DocTree from '@/components/doc-tree';
import UrlForm from '@/components/url-form';
import DocViewer from '@/components/doc-viewer';
import { fetchTree, fetchContent } from '@/lib/github/api';
import { processMarkdown } from '@/lib/markdown/processor';
import DocViewClient from '@/components/doc-view-client';
import { ApiErrorException, type FileTreeNode } from '@/lib/types';

interface PageProps {
  params: Promise<{ owner: string; repo: string; path?: string | string[] }>;
  searchParams: Promise<{ root?: string; ref?: string }>;
}

export default async function Page({ params, searchParams }: PageProps) {
  const { owner, repo, path } = await params;
  const sp = await searchParams;
  const root = sp?.root || '';
  const ref = sp?.ref || null;
  let tree: { nodes: FileTreeNode[] } = { nodes: [] };
  let initialFilePath: string | null = null;
  let rendered = '<div />';
  let serverError: { code?: string; message?: string } | null = null;

  try {
    tree = await fetchTree(owner, repo, root, ref, process.env.GITHUB_TOKEN);
    // If the route pointed to a specific file (deep link), prefer that file
    const selectedPath = path
      ? Array.isArray(path)
        ? path.join('/')
        : path
      : null;
    initialFilePath =
      selectedPath || tree.nodes?.find((n) => n.type === 'file')?.path || null;

    if (initialFilePath) {
      const content = await fetchContent(
        owner,
        repo,
        initialFilePath,
        ref,
        process.env.GITHUB_TOKEN,
      );
      rendered = await processMarkdown(content.content, {
        owner,
        repo,
        rootPath: root,
        ref,
      });
    }
  } catch (err: unknown) {
    if (err instanceof ApiErrorException) {
      // If access denied and no server token, delegate to client-side flow
      serverError = { code: err.code, message: err.message };
      tree = { nodes: [] };
    } else {
      throw err;
    }
  }

  return (
    <div className="min-h-screen flex">
      <aside className="w-80 border-r p-4">
        <UrlForm />
        {serverError &&
        serverError.code === 'ACCESS_DENIED' &&
        !process.env.GITHUB_TOKEN ? (
          <DocViewClient
            owner={owner}
            repo={repo}
            root={root}
            refProp={ref}
            initialError={serverError}
            selectedPath={initialFilePath}
          />
        ) : (
          <DocTree
            nodes={tree.nodes}
            owner={owner}
            repo={repo}
            root={root}
            refProp={ref}
            selectedPath={initialFilePath}
          />
        )}
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        <DocViewer
          renderedHtml={rendered}
          title={initialFilePath ? initialFilePath.split('/').pop() : undefined}
        />
      </main>
    </div>
  );
}
