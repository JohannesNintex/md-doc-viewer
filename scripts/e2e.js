// Simple end-to-end test script for local dev server
const base = process.env.BASE || 'http://localhost:3001';
const timeout = ms => new Promise(r => setTimeout(r, ms));

async function waitForServer() {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(base + '/');
      if (res.ok) return true;
    } catch {}
    await timeout(1000);
  }
  return false;
}

async function run() {
  console.log('Base URL:', base);
  const ready = await waitForServer();
  if (!ready) {
    console.error('Server not ready on', base);
    process.exit(2);
  }

  try {
    console.log('POST /api/github/tree');
    const treeRes = await fetch(base + '/api/github/tree', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner: 'microsoft', repo: 'vscode', rootPath: 'docs', ref: null }),
    });
    const treeBody = await treeRes.json();
    console.log('tree status', treeRes.status);
    if (!treeRes.ok) {
      console.error('tree error:', treeBody);
      process.exit(1);
    }
    console.log('nodes count:', (treeBody.nodes || []).length);
    const first = (treeBody.nodes || [])[0];
    if (!first) {
      console.log('no nodes');
      process.exit(0);
    }
    console.log('first path:', first.path);

    console.log('POST /api/github/content');
    const contentRes = await fetch(base + '/api/github/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner: 'microsoft', repo: 'vscode', path: first.path, ref: null }),
    });
    const contentBody = await contentRes.json();
    console.log('content status', contentRes.status);
    if (!contentRes.ok) {
      console.error('content error:', contentBody);
      process.exit(1);
    }
    console.log('content keys:', Object.keys(contentBody));
    if (contentBody.renderedHtml) console.log('renderedHtml length:', contentBody.renderedHtml.length);
    else if (contentBody.content) console.log('content length:', contentBody.content.length);
    else console.log('no content returned');
  } catch (e) {
    console.error('Error during e2e:', e);
    process.exit(1);
  }
}

run();
