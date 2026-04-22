'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FileTreeNode } from '../lib/types';

export default function DocTree({
  nodes,
  owner,
  repo,
  root,
  refProp,
}: {
  nodes: FileTreeNode[];
  owner: string;
  repo: string;
  root?: string;
  refProp?: string | null;
}) {
  return (
    <nav aria-label="Document tree" className="w-64 overflow-auto">
      <ul className="p-2">
        {nodes.map((n) => (
          <TreeNode
            key={n.path}
            node={n}
            owner={owner}
            repo={repo}
            root={root}
            refProp={refProp}
          />
        ))}
      </ul>
    </nav>
  );
}

function TreeNode({
  node,
  owner,
  repo,
  root,
  refProp,
}: {
  node: FileTreeNode;
  owner: string;
  repo: string;
  root?: string;
  refProp?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isDir = node.type === 'directory';

  function handleClick(e?: React.MouseEvent) {
    if (isDir) {
      setOpen((s) => !s);
      return;
    }
    const refQuery = refProp ? `&ref=${encodeURIComponent(refProp)}` : '';
    const rootQuery = root ? `?root=${encodeURIComponent(root)}` : '?root=';
    const path = encodeURIComponent(node.path);
    router.push(`/view/${owner}/${repo}/${path}${rootQuery}${refQuery}`);
    if (e) e.preventDefault();
  }

  return (
    <li className="mb-1">
      <div className="flex items-center gap-2">
        <button
          onClick={handleClick}
          className="flex items-center gap-2 text-left text-sm truncate"
        >
          <span className="text-sm">{isDir ? (open ? '📂' : '📁') : '📄'}</span>
          <span>{node.name || node.path}</span>
        </button>
      </div>
      {isDir && open && node.children && (
        <ul className="pl-4">
          {node.children.map((c) => (
            <TreeNode
              key={c.path}
              node={c}
              owner={owner}
              repo={repo}
              root={root}
              refProp={refProp}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
