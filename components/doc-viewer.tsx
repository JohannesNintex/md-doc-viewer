import React from 'react';

export default function DocViewer({
  renderedHtml,
  title,
}: {
  renderedHtml: string;
  title?: string | null;
}) {
  const parts = title ? title.split('/') : [];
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
      <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
    </article>
  );
}
