import { fetchTree } from '../../../../lib/github/api';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { owner, repo, rootPath = '', ref = null } = body;
    const token = req.headers.get('x-github-token') || process.env.GITHUB_TOKEN;
    const result = await fetchTree(owner, repo, rootPath, ref, token || undefined);
    return NextResponse.json(result);
  } catch (err: any) {
    const status = err?.status || 500;
    const message = err?.message || 'Unexpected error';
    return new Response(JSON.stringify({ error: message }), { status, headers: { 'Content-Type': 'application/json' } });
  }
}
