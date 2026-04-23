import { fetchContent } from '../../../../lib/github/api';
import { NextResponse } from 'next/server';
import { ApiErrorException } from '../../../../lib/types';
import { processMarkdown } from '../../../../lib/markdown/processor';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { owner, repo, path, ref = null } = body;
    // Basic input validation
    const validName = (s: unknown): s is string => typeof s === 'string' && /^[A-Za-z0-9_.-]{1,100}$/.test(s);
    if (!validName(owner) || !validName(repo) || typeof path !== 'string' || path.length === 0 || path.length > 2000) {
      return new Response(JSON.stringify({ error: 'Invalid request parameters' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    const token = req.headers.get('x-github-token') || process.env.GITHUB_TOKEN;
    const result = await fetchContent(owner, repo, path, ref, token || undefined);
    // Attempt to process markdown server-side to return rendered HTML for client fallback
    try {
      const rendered = await processMarkdown(result.content, { owner, repo, rootPath: '', ref });
      return NextResponse.json({ ...result, renderedHtml: rendered });
    } catch {
      return NextResponse.json(result);
    }
  } catch (err: unknown) {
    if (err instanceof ApiErrorException) {
      const body = { error: err.message, code: err.code, rateLimitResetAt: err.rateLimitResetAt };
      return new Response(JSON.stringify(body), { status: err.status || 500, headers: { 'Content-Type': 'application/json' } });
    }
    const status = (err && typeof err === 'object' && 'status' in err && typeof (err as { status?: number }).status === 'number') ? (err as { status: number }).status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected error';
    return new Response(JSON.stringify({ error: message }), { status, headers: { 'Content-Type': 'application/json' } });
  }
}
