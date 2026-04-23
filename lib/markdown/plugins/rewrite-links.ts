import { visit } from 'unist-util-visit';
import type { Node } from 'unist';

interface Options {
  owner: string;
  repo: string;
  rootPath?: string;
  ref?: string | null;
}

interface MdastLink extends Node {
  type: 'link';
  url: string;
}

export default function rewriteLinks(options: Options) {
  return (tree: Node) => {
    visit(tree, 'link', (node: MdastLink) => {
      const url: string = node.url || '';
      if (!url) return;
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) return; // absolute
      if (!/\.md(\b|$)/i.test(url)) return;

      const target = url.split('#')[0].replace(/^\.\/|^\.\.\//, '');
      const hash = url.includes('#') ? '#' + url.split('#').slice(1).join('#') : '';
      const refQuery = options.ref ? `&ref=${encodeURIComponent(options.ref)}` : '';
      const root = options.rootPath || '';
      node.url = `/view/${options.owner}/${options.repo}/${encodeURIComponent(target)}?root=${encodeURIComponent(root)}${refQuery}${hash}`;
    });
  };
}
