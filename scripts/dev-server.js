// Runs the project locally: serves public/ and the API, like Vercel does.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as gameApi from '../api/game.js';
import * as hostApi from '../api/host.js';

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));

const API_ROUTES = {
  '/api/game': gameApi,
  '/api/host': hostApi,
};

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.m4a': 'audio/mp4',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

async function serveApi(api, req, url) {
  const handler = api[req.method];
  if (!handler) return new Response(null, { status: 405 });
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const chunks = hasBody ? await Array.fromAsync(req) : [];
  const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
  return handler(new Request(url, { method: req.method, headers: req.headers, body }));
}

async function serveFile(pathname) {
  const requested = normalize(decodeURIComponent(pathname));
  const name = requested === '/' ? '/index.html' : requested;
  // Matches Vercel's cleanUrls: /page serves page.html.
  const file = join(PUBLIC_DIR, extname(name) ? name : `${name}.html`);
  try {
    const type = CONTENT_TYPES[extname(file)] ?? 'application/octet-stream';
    return new Response(await readFile(file), {
      headers: { 'Content-Type': type, 'Cache-Control': 'no-store' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const api = API_ROUTES[url.pathname];
    const response = await (api ? serveApi(api, req, url) : serveFile(url.pathname));
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end();
  }
});

server.listen(PORT, 'localhost', () => console.log(`Bingo TV: http://localhost:${PORT}`));
