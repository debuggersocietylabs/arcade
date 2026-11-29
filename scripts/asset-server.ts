import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import type { Connect, Plugin } from 'vite';

/**
 * Serve the shared asset library (repo debuggersocietylabs/arcade-assets) at /arcade-assets/ in dev and preview,
 * exactly where GitHub Pages serves it in production. Uses a local clone when there is one
 * ($ARCADE_ASSETS_DIR, ./arcade-assets or ../arcade-assets), otherwise fetches from the published site.
 */
const PREFIX = '/arcade-assets/';
const PUBLISHED = 'https://debuggersocietylabs.github.io/arcade-assets/';
const TYPES: Record<string, string> = {
  '.glb': 'model/gltf-binary', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.hdr': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.md': 'text/markdown',
};

function localDir(root: string): string | undefined {
  return [process.env.ARCADE_ASSETS_DIR, join(root, 'arcade-assets'), join(root, '..', 'arcade-assets')]
    .filter((d): d is string => !!d)
    .map((d) => resolve(d))
    .find((d) => existsSync(join(d, 'catalog.json')));
}

export function assetServer(root: string): Plugin {
  const dir = localDir(root);
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = decodeURIComponent((req.url ?? '').split('?')[0]!);
    if (!url.startsWith(PREFIX)) return next();
    const rel = url.slice(PREFIX.length);
    if (dir) {
      const file = resolve(dir, rel);
      if (!file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) {
        res.statusCode = 404;
        return res.end('asset not found');
      }
      res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
      return void createReadStream(file).pipe(res);
    }
    fetch(new URL(rel, PUBLISHED))
      .then(async (r) => {
        res.statusCode = r.status;
        res.setHeader('Content-Type', r.headers.get('content-type') ?? 'application/octet-stream');
        res.end(Buffer.from(await r.arrayBuffer()));
      })
      .catch(() => {
        res.statusCode = 502;
        res.end('asset library unreachable');
      });
  };
  return {
    name: 'arcade-asset-server',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  };
}
