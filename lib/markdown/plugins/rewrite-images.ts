import { visit } from 'unist-util-visit';
import type { Node } from 'unist';

interface Options {
  owner: string;
  repo: string;
  ref?: string | null;
}

interface HastElement extends Node {
  type: 'element';
  tagName: string;
  properties?: Record<string, unknown> & { src?: string };
}

export default function rewriteImages(options: Options) {
  return (tree: Node) => {
    visit(tree, 'element', (node: HastElement) => {
      if (node.tagName !== 'img') return;
      const props = node.properties || {};
      const src = typeof props.src === 'string' ? props.src : '';
      if (!src || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(src)) return; // absolute or data
      const ref = options.ref || 'main';
      const imagePath = src.replace(/^\.\/|^\.\.\//, '');
      node.properties = {
        ...props,
        src: `https://raw.githubusercontent.com/${options.owner}/${options.repo}/${ref}/${imagePath}`,
      };
    });
  };
}
