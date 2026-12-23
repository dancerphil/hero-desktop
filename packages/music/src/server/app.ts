import { execFile } from 'node:child_process';
import { Hono, type Context } from 'hono';
import type { MusicEventInput, MusicRoamConfig, MusicTrack } from '../shared/music.js';
import { fetchBilibiliAudio, getBilibiliAlbum, searchBilibili } from './bilibili.js';
import { openDb } from './db.js';
import { loadConfig, roam, saveConfig } from './roam.js';

const PROXIED_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges'];
const TRACK_COLUMNS = 'bvid, cid, page, page_count AS pageCount, title, album_title AS albumTitle, part_title AS partTitle, artist, cover, duration, tags';

type TrackRow = Omit<MusicTrack, 'tags'> & { tags: string };

const mapRow = (row: TrackRow): MusicTrack => ({
    ...row,
    albumTitle: row.albumTitle || row.title,
    tags: JSON.parse(row.tags) as string[],
});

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
    const listFavorites = () => (db.prepare(`SELECT ${TRACK_COLUMNS} FROM music_favorite ORDER BY created_at DESC, page ASC`).all() as TrackRow[]).map(mapRow);
    const insertFavorite = db.prepare(
        `INSERT OR IGNORE INTO music_favorite (bvid, cid, page, page_count, title, album_title, part_title, artist, cover, duration, tags)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    const api = new Hono()
        .get('/search', async (c) => {
            const query = c.req.query('q')?.trim();
            return c.json(query ? await searchBilibili(query) : []);
        })
        .get('/album/:bvid', async c => c.json(await getBilibiliAlbum(c.req.param('bvid'))))
        .get('/roam', async c => c.json(await roam(db)))
        .get('/setting', c => c.json(loadConfig(db)))
        .put('/setting', async (c) => {
            saveConfig(db, await c.req.json<Partial<MusicRoamConfig>>());
            return c.json({ ok: true });
        })
        .get('/favorite', c => c.json(listFavorites()))
        .post('/favorite', async (c) => {
            const t = await c.req.json<MusicTrack>();
            insertFavorite.run(t.bvid, t.cid, t.page, t.pageCount, t.title, t.albumTitle, t.partTitle, t.artist, t.cover, t.duration, JSON.stringify(t.tags));
            return c.json({ ok: true });
        })
        .post('/favorite/album/:bvid', async (c) => {
            const tracks = await getBilibiliAlbum(c.req.param('bvid'));
            for (const t of tracks) {
                insertFavorite.run(t.bvid, t.cid, t.page, t.pageCount, t.title, t.albumTitle, t.partTitle, t.artist, t.cover, t.duration, JSON.stringify(t.tags));
            }
            return c.json(listFavorites());
        })
        .delete('/favorite/album/:bvid', (c) => {
            db.prepare('DELETE FROM music_favorite WHERE bvid = ?').run(c.req.param('bvid'));
            return c.json({ ok: true });
        })
        .delete('/favorite/:bvid/:cid', (c) => {
            db.prepare('DELETE FROM music_favorite WHERE bvid = ? AND cid = ?')
                .run(c.req.param('bvid'), Number(c.req.param('cid')));
            return c.json({ ok: true });
        })
        .get('/history', (c) => {
            const rows = db.prepare(`SELECT ${TRACK_COLUMNS} FROM music_history ORDER BY played_at DESC LIMIT 200`).all() as TrackRow[];
            return c.json(rows.map(mapRow));
        })
        .post('/history', async (c) => {
            const t = await c.req.json<MusicTrack>();
            db.prepare(
                `INSERT INTO music_history (bvid, cid, page, page_count, title, album_title, part_title, artist, cover, duration, tags)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON CONFLICT (bvid, cid) DO UPDATE SET
                   page = excluded.page, page_count = excluded.page_count, title = excluded.title,
                   album_title = excluded.album_title, part_title = excluded.part_title, artist = excluded.artist,
                   cover = excluded.cover, duration = excluded.duration, tags = excluded.tags, played_at = datetime('now')`,
            ).run(t.bvid, t.cid, t.page, t.pageCount, t.title, t.albumTitle, t.partTitle, t.artist, t.cover, t.duration, JSON.stringify(t.tags));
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
            const result = await fetchBilibiliAudio({
                bvid: c.req.param('bvid'),
                cid: Number(c.req.param('cid')),
                range: c.req.header('Range'),
            });
            if (!result) return c.json({ error: '无可用音频' }, 404);
            const headers = new Headers();
            for (const name of PROXIED_HEADERS) {
                const value = result.upstream.headers.get(name);
                if (value) headers.set(name, value);
            }
            headers.set('content-type', result.mimeType);
            return new Response(result.upstream.body, { status: result.upstream.status, headers });
        });

    const app = new Hono()
        .get('/health', c => c.json({ ok: true }))
        .route('/api/music', api);

    if (options.staticHandler) {
        app.all('*', options.staticHandler);
    }

    return app;
};
