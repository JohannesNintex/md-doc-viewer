"use client";
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FileTreeNode } from '../lib/types';

export default function DocTree({
  nodes,
  owner,
  repo,
  root,
  refProp,
  selectedPath,
}: {
  nodes: FileTreeNode[];
  owner: string;
  repo: string;
  root?: string;
  refProp?: string | null;
  selectedPath?: string | null;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Auto-collapse sidebar on small screens
    const m = window.matchMedia('(max-width: 640px)');
    const apply = () => setCollapsed(m.matches);
    apply();
    m.addEventListener('change', apply);
    return () => m.removeEventListener('change', apply);
  }, []);

  return (
    <div className="w-full">
      <div className="sm:hidden p-2">
        <button
          aria-expanded={!collapsed}
          aria-controls="doc-tree"
          onClick={() => setCollapsed((s) => !s)}
          className="px-3 py-2 bg-slate-100 rounded"
        >
          {collapsed ? 'Show tree' : 'Hide tree'}
        </button>
      </div>
      <nav
        id="doc-tree"
        aria-label="Document tree"
        className={`sm:w-64 ${collapsed ? 'hidden sm:block' : 'block'} overflow-auto`}
        ref={containerRef}
      >
        <ul className="p-2">
          {nodes.map((n) => (
            <TreeNode
              key={n.path}
              node={n}
              owner={owner}
              repo={repo}
              root={root}
              refProp={refProp}
              selectedPath={selectedPath}
            />
          ))}
        </ul>
      </nav>
    </div>
  );
}

function TreeNode({
  node,
  owner,
  repo,
  root,
  refProp,
  selectedPath,
}: {
  node: FileTreeNode;
  owner: string;
  repo: string;
  root?: string;
  refProp?: string | null;
  selectedPath?: string | null;
}) {
  const router = useRouter();
  // Auto-open directories that contain the selectedPath
  function hasDescendant(n: FileTreeNode, target?: string | null): boolean {
    if (!target) return false;
    if (n.type === 'file' && n.path === target) return true;
    if (!n.children) return false;
    for (const c of n.children) {
      if (c.path === target) return true;
      if (c.type === 'directory' && hasDescendant(c, target)) return true;
    }
    return false;
  }

  const [open, setOpen] = useState(() =>
    node.type === 'directory' ? hasDescendant(node, selectedPath) : false,
  );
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

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
      return;
    }
    if (e.key === 'ArrowRight' && isDir) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowLeft' && isDir) {
      setOpen(false);
      return;
    }
  }

  return (
    <li className="mb-1">
      <div className="flex items-center gap-2">
        <button
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          aria-expanded={isDir ? open : undefined}
          role={isDir ? 'treeitem' : 'link'}
          className={
            `flex items-center gap-2 text-left text-sm truncate ` +
            (node.path === selectedPath
              ? 'bg-slate-200 px-2 py-1 rounded font-semibold'
              : '')
          }
        >
          <span className="text-sm" aria-hidden>
            {isDir ? (open ? '📂' : '📁') : '📄'}
          </span>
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
              selectedPath={selectedPath}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
