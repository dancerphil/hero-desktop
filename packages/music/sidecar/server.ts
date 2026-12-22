import fs from 'node:fs';
import path from 'node:path';
import sea from 'node:sea';
import url from 'node:url';
import { serve } from '@hono/node-server';
import { createApp } from '../src/server/app.js';

const PORT = Number(process.env.PORT ?? 0);

const MIME_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.json': 'application/json; charset=utf-8',
    '.woff2': 'font/woff2',
};

const contentType = (pathname: string) => MIME_TYPES[path.extname(pathname)] ?? 'application/octet-stream';

const createSeaStaticHandler = () => {
    const keys = new Set(sea.getAssetKeys());
    return (c: { req: { path: string } }) => {
        const key = keys.has(c.req.path) ? c.req.path : '/index.html';
        const body = sea.getRawAsset(key);
        return new Response(body, { headers: { 'Content-Type': contentType(key) } });
    };
};

const createDiskStaticHandler = () => {
    const distDir = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../dist');
    return (c: { req: { path: string } }) => {
        const candidate = path.join(distDir, c.req.path === '/' ? 'index.html' : c.req.path);
        const filePath = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
            ? candidate
            : path.join(distDir, 'index.html');
        return new Response(fs.readFileSync(filePath), { headers: { 'Content-Type': contentType(filePath) } });
    };
};

const app = createApp({
    staticHandler: sea.isSea() ? createSeaStaticHandler() : createDiskStaticHandler(),
});

serve({ fetch: app.fetch, hostname: '127.0.0.1', port: PORT }, (info) => {
    console.log(`[sidecar] listening on 127.0.0.1:${info.port}`);
});
