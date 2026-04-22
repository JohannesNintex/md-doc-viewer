import DocTree from '../../../../../../components/doc-tree';
import UrlForm from '../../../../../../components/url-form';
import { fetchTree, fetchContent } from '../../../../../lib/github/api';
import { processMarkdown } from '../../../../../lib/markdown/processor';

// Note: Next.js 16 params may be Promise — keep simple here
export default async function Page({ params, searchParams }: any) {
  const owner = params.owner;
  const repo = params.repo;
  const root = searchParams?.root || '';
  const ref = searchParams?.ref || null;

  const tree = await fetchTree(
    owner,
    repo,
    root,
    ref,
    process.env.GITHUB_TOKEN,
  );

  // Pick first file for initial content if exists
  const firstFile = tree.nodes?.find((n: any) => n.type === 'file') || null;
  let rendered = '<div />';
  if (firstFile) {
    const content = await fetchContent(
      owner,
      repo,
      firstFile.path,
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

  return (
    <div className="min-h-screen flex">
      <aside className="w-80 border-r p-4">
        <UrlForm />
        <DocTree
          nodes={tree.nodes}
          owner={owner}
          repo={repo}
          root={root}
          refProp={ref}
        />
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        <div dangerouslySetInnerHTML={{ __html: rendered }} />
      </main>
    </div>
  );
}
