'use client';
import React, { useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';

interface DocViewerProps {
  markdown: string;
  title?: string | null;
  owner?: string;
  repo?: string;
  rootPath?: string;
  refProp?: string | null;
  /**
   * Path of the current file within the repo. Used to resolve relative links
   * and images against the file's directory rather than the repo root.
   */
  filePath?: string | null;
}

// Extend the default GitHub-flavoured sanitization schema to permit a few
// commonly used attributes (class names from syntax highlighters, image
// dimensions, etc.) while still stripping scripts and event handlers.
const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...(defaultSchema.attributes || {}),
    '*': [...(defaultSchema.attributes?.['*'] || []), 'className', 'style'],
    code: [...(defaultSchema.attributes?.code || []), 'className'],
    span: [...(defaultSchema.attributes?.span || []), 'className', 'style'],
    img: [
      ...(defaultSchema.attributes?.img || []),
      'width',
      'height',
      'loading',
      'align',
    ],
  },
};

function isAbsoluteUrl(url: string) {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url) || url.startsWith('//');
}

function encodePath(p: string) {
  return p.split('/').map(encodeURIComponent).join('/');
}

/**
 * Resolve a relative path (e.g. "./foo.md", "../bar/baz.png") against a base
 * directory. Returns a clean repo-relative path with no leading "./" or "../".
 */
function resolveRelative(base: string, relative: string): string {
  const baseParts = base ? base.split('/').filter(Boolean) : [];
  const relParts = relative.split('/');
  for (const part of relParts) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      baseParts.pop();
    } else {
      baseParts.push(part);
    }
  }
  return baseParts.join('/');
}

export default function DocViewer({
  markdown,
  title,
  owner,
  repo,
  rootPath = '',
  refProp,
  filePath,
}: DocViewerProps) {
  const parts = title ? title.split('/') : [];
  const ref = refProp || 'main';

  // Directory of the current file (relative to repo root). Used as the base
  // when resolving relative links and images.
  const baseDir = useMemo(() => {
    if (!filePath) return '';
    const idx = filePath.lastIndexOf('/');
    return idx >= 0 ? filePath.slice(0, idx) : '';
  }, [filePath]);

  const components: Components = useMemo(
    () => ({
      a({ href, children, ...props }) {
        if (
          !href ||
          isAbsoluteUrl(href) ||
          href.startsWith('/') ||
          href.startsWith('#') ||
          href.startsWith('mailto:')
        ) {
          return (
            <a href={href} {...props}>
              {children}
            </a>
          );
        }
        if (owner && repo && /\.md(\b|$)/i.test(href.split('#')[0])) {
          const [pathPart, hash] = href.split('#');
          const target = resolveRelative(baseDir, pathPart);
          const refQuery = refProp ? `&ref=${encodeURIComponent(refProp)}` : '';
          const newHref = `/view/${owner}/${repo}/${encodePath(target)}?root=${encodeURIComponent(rootPath)}${refQuery}${hash ? '#' + hash : ''}`;
          return (
            <a href={newHref} {...props}>
              {children}
            </a>
          );
        }
        return (
          <a href={href} {...props}>
            {children}
          </a>
        );
      },
      img({ src, alt, ...props }) {
        if (
          typeof src === 'string' &&
          owner &&
          repo &&
          !isAbsoluteUrl(src) &&
          !src.startsWith('/')
        ) {
          const target = resolveRelative(baseDir, src);
          const newSrc = `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${encodePath(target)}`;
          // eslint-disable-next-line @next/next/no-img-element
          return <img src={newSrc} alt={alt || ''} {...props} />;
        }
        // eslint-disable-next-line @next/next/no-img-element
        return (
          <img src={src as string | undefined} alt={alt || ''} {...props} />
        );
      },
    }),
    [owner, repo, rootPath, refProp, ref, baseDir],
  );

  return (
    <article className="prose max-w-none">
      <div className="mb-3 text-sm text-slate-600">
        {parts.length > 1 ? (
          parts.map((p, i) => (
            <span key={i} className="mr-1">
              {p}
              {i < parts.length - 1 ? ' / ' : ''}
            </span>
          ))
        ) : (
          <span>{title}</span>
        )}
      </div>
      {title ? <h1 className="mb-4 text-xl font-semibold">{title}</h1> : null}
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, sanitizeSchema]]}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </article>
  );
}
