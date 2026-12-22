import { execFile } from 'node:child_process';
import { Hono, type Context } from 'hono';
import type { MusicEventInput, MusicRoamConfig, MusicTrack } from '../shared/music.js';
import { getBilibiliStream, searchBilibili } from './bilibili.js';
import { openDb } from './db.js';
import { loadConfig, roam, saveConfig } from './roam.js';

const PROXIED_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges'];

const bilibiliUrl = (input: { bvid: string; page?: number }) => {
    const base = `https://www.bilibili.com/video/${encodeURIComponent(input.bvid)}`;
    return input.page && input.page > 1 ? `${base}?p=${input.page}` : base;
};

export interface CreateAppOptions {
    dbPath?: string;
    staticHandler?: (c: Context) => Response | Promise<Response>;
}

export const createApp = (options: CreateAppOptions = {}) => {
    const db = openDb(options.dbPath);

    const api = new Hono()
        .get('/search', async (c) => {
            const query = c.req.query('q')?.trim();
            if (!query) return c.json([]);
            return c.json(await searchBilibili(query));
        })
        .get('/roam', async (c) => {
            return c.json(await roam(db));
        })
        .get('/setting', (c) => {
            return c.json(loadConfig(db));
        })
        .put('/setting', async (c) => {
            saveConfig(db, await c.req.json<MusicRoamConfig>());
            return c.json({ ok: true });
        })
        .get('/favorite', (c) => {
            const rows = db.prepare(
                `SELECT bvid, cid, page, title, artist, cover, duration, tags
                 FROM music_favorite ORDER BY created_at DESC`,
            ).all() as (Omit<MusicTrack, 'tags'> & { tags: string })[];
            return c.json(rows.map(row => ({ ...row, tags: JSON.parse(row.tags) as string[] })));
        })
        .post('/favorite', async (c) => {
            const track = await c.req.json<MusicTrack>();
            db.prepare(
                `INSERT OR IGNORE INTO music_favorite (bvid, cid, page, title, artist, cover, duration, tags)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            ).run(track.bvid, track.cid, track.page, track.title, track.artist, track.cover, track.duration, JSON.stringify(track.tags));
            return c.json({ ok: true });
        })
        .delete('/favorite/:bvid/:cid', (c) => {
            db.prepare('DELETE FROM music_favorite WHERE bvid = ? AND cid = ?')
                .run(c.req.param('bvid'), Number(c.req.param('cid')));
            return c.json({ ok: true });
        })
        .get('/history', (c) => {
            const rows = db.prepare(
                `SELECT bvid, cid, page, title, artist, cover, duration, tags
                 FROM music_history ORDER BY played_at DESC LIMIT 200`,
            ).all() as (Omit<MusicTrack, 'tags'> & { tags: string })[];
            return c.json(rows.map(row => ({ ...row, tags: JSON.parse(row.tags) as string[] })));
        })
        .post('/history', async (c) => {
            const track = await c.req.json<MusicTrack>();
            db.prepare(
                `INSERT INTO music_history (bvid, cid, page, title, artist, cover, duration, tags)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                 ON CONFLICT (bvid, cid) DO UPDATE SET
                   page = excluded.page, title = excluded.title, artist = excluded.artist,
                   cover = excluded.cover, duration = excluded.duration, tags = excluded.tags,
                   played_at = datetime('now')`,
            ).run(track.bvid, track.cid, track.page, track.title, track.artist, track.cover, track.duration, JSON.stringify(track.tags));
            return c.json({ ok: true });
        })
        .delete('/history', (c) => {
            db.prepare('DELETE FROM music_history').run();
            return c.json({ ok: true });
        })
        .post('/event', async (c) => {
            const event = await c.req.json<MusicEventInput>();
            db.prepare(
                `INSERT INTO music_event (bvid, cid, artist, tags, type, position_ms)
                 VALUES (?, ?, ?, ?, ?, ?)`,
            ).run(event.bvid, event.cid, event.artist, JSON.stringify(event.tags), event.type, event.positionMs);
            return c.json({ ok: true });
        })
        .post('/open', async (c) => {
            const target = await c.req.json<{ bvid: string; page?: number }>();
            execFile('open', [bilibiliUrl(target)]);
            return c.json({ ok: true });
        })
        .get('/stream/:bvid/:cid', async (c) => {
            const stream = await getBilibiliStream({
                bvid: c.req.param('bvid'),
                cid: Number(c.req.param('cid')),
            });
            if (!stream) return c.json({ error: '无可用音频' }, 404);
            const range = c.req.header('Range');
            const upstream = await fetch(stream.url, {
                headers: range ? { ...stream.headers, Range: range } : stream.headers,
            });
            const headers = new Headers();
            for (const name of PROXIED_HEADERS) {
                const value = upstream.headers.get(name);
                if (value) headers.set(name, value);
            }
            return new Response(upstream.body, { status: upstream.status, headers });
        });

    const app = new Hono()
        .get('/health', c => c.json({ ok: true }))
        .route('/api/music', api);

    if (options.staticHandler) {
        app.all('*', options.staticHandler);
    }

    return app;
};
