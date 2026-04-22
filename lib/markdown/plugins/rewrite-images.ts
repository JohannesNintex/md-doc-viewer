import { visit } from 'unist-util-visit';

interface Options {
  owner: string;
  repo: string;
  ref?: string | null;
}

export default function rewriteImages(options: Options) {
  return (tree: any) => {
    visit(tree, 'element', (node: any) => {
      if (node.tagName !== 'img') return;
      const props = node.properties || {};
      const src = props.src || '';
      if (!src || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(src)) return; // absolute or data
      const ref = options.ref || 'main';
      const imagePath = String(src).replace(/^\.\/|^\.\.\//, '');
      node.properties.src = `https://raw.githubusercontent.com/${options.owner}/${options.repo}/${ref}/${imagePath}`;
    });
  };
}
