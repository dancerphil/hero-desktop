import type { MusicTrack } from '../shared/music.js';

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const REFERER = 'https://www.bilibili.com/';
const MUSIC_TIDS = new Set([3, 28, 29, 30, 31, 59, 130, 193, 267]);
const STREAM_TTL_MS = 10 * 60 * 1000;

const cache = { buvid3: '' };
const streamCache = new Map<string, { urls: string[]; mimeType: string; expiresAt: number }>();

interface BilibiliSearchVideo {
    bvid: string; title: string; author: string; pic: string; duration: string; tag: string; typename: string;
}
interface BilibiliArchive {
    bvid: string; cid: number; videos: number; tid: number; tname: string; pic: string; title: string; duration: number; owner: { name: string };
}
interface BilibiliPage {
    cid: number; page: number; part: string; duration: number;
}
type TrackBase = Omit<MusicTrack, 'cid' | 'page' | 'pageCount' | 'albumTitle' | 'partTitle'>;

const HTML_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };
const decodeHtml = (text: string) => text
    .replaceAll(/<[^>]+>/g, '')
    .replaceAll(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
        if (code.startsWith('#x') || code.startsWith('#X')) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
        if (code.startsWith('#')) return String.fromCodePoint(Number(code.slice(1)));
        return HTML_ENTITIES[code.toLowerCase()] ?? match;
    });

const fetchJson = async <T>(url: string, headers: Record<string, string>) => {
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return response.json() as Promise<T>;
};

const getBuvid3 = async () => {
    if (cache.buvid3) return cache.buvid3;
    const spi = await fetchJson<{ data: { b_3: string } }>('https://api.bilibili.com/x/frontend/finger/spi', { 'User-Agent': USER_AGENT, 'Referer': REFERER });
    cache.buvid3 = spi.data.b_3;
    return cache.buvid3;
};

const bilibiliGet = async <T>(url: string) => {
    const buvid3 = await getBuvid3();
    return fetchJson<{ data: T }>(url, { 'User-Agent': USER_AGENT, 'Referer': REFERER, 'Cookie': `buvid3=${buvid3}` });
};

const parseDuration = (text: string) => text.split(':').reduce((total, part) => total * 60 + Number(part), 0);
const normalizeCover = (pic: string) => (pic ? pic.replace(/^(https?:)?\/\//, 'https://') : null);

const buildTracks = (base: TrackBase, pages: BilibiliPage[]): MusicTrack[] => {
    if (pages.length === 0) return [];
    if (pages.length === 1) {
        const [only] = pages;
        return [{ ...base, cid: only.cid, page: only.page, pageCount: 1, albumTitle: base.title, partTitle: '', duration: only.duration || base.duration }];
    }
    return pages.map((part) => {
        const partTitle = part.part || `P${part.page}`;
        return { ...base, cid: part.cid, page: part.page, pageCount: pages.length, title: `${base.title} - ${partTitle}`, albumTitle: base.title, partTitle, duration: part.duration };
    });
};

const expandPages = async (base: TrackBase): Promise<MusicTrack[]> => {
    const { data: pages } = await bilibiliGet<BilibiliPage[] | undefined>(
        `https://api.bilibili.com/x/player/pagelist?bvid=${encodeURIComponent(base.bvid)}`,
    );
    return buildTracks(base, pages ?? []);
};

const expandMusicArchives = async (archives: BilibiliArchive[]) => {
    const groups = await Promise.all(
        archives.filter(item => MUSIC_TIDS.has(item.tid)).map((archive) => {
            const base: TrackBase = {
                bvid: archive.bvid, title: archive.title, artist: archive.owner.name,
                cover: normalizeCover(archive.pic), duration: archive.duration, tags: archive.tname ? [archive.tname] : [],
            };
            return archive.videos <= 1 && archive.cid > 0
                ? [{ ...base, cid: archive.cid, page: 1, pageCount: 1, albumTitle: base.title, partTitle: '' }]
                : expandPages(base);
        }),
    );
    return groups.flat();
};

export const searchBilibili = async (query: string, options: { tids?: number; page?: number } = {}): Promise<MusicTrack[]> => {
    const params = new URLSearchParams({ search_type: 'video', keyword: query });
    if (options.tids) params.set('tids', String(options.tids));
    if (options.page && options.page > 1) params.set('page', String(options.page));
    const data = await bilibiliGet<{ result?: BilibiliSearchVideo[] }>(`https://api.bilibili.com/x/web-interface/search/type?${params}`);
    const groups = await Promise.all(
        (data.data.result ?? []).map(video => expandPages({
            bvid: video.bvid, title: decodeHtml(video.title), artist: video.author,
            cover: normalizeCover(video.pic), duration: parseDuration(video.duration), tags: [video.typename, ...video.tag.split(',')].filter(Boolean),
        })),
    );
    return groups.flat();
};

export const getRelatedBilibili = async (bvid: string): Promise<MusicTrack[]> => {
    const data = await bilibiliGet<BilibiliArchive[] | undefined>(`https://api.bilibili.com/x/web-interface/archive/related?bvid=${encodeURIComponent(bvid)}`);
    return expandMusicArchives(data.data ?? []);
};

export const getMusicRegionBilibili = async (): Promise<MusicTrack[]> => {
    const data = await bilibiliGet<{ archives?: BilibiliArchive[] }>('https://api.bilibili.com/x/web-interface/dynamic/region?rid=3&ps=30');
    return expandMusicArchives(data.data.archives ?? []);
};

export const getBilibiliAlbum = async (bvid: string): Promise<MusicTrack[]> => {
    const { data } = await bilibiliGet<{ title: string; pic: string; duration: number; tname: string; owner: { name: string }; pages?: BilibiliPage[] }>(
        `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
    );
    return buildTracks({
        bvid, title: data.title, artist: data.owner.name,
        cover: normalizeCover(data.pic), duration: data.duration, tags: data.tname ? [data.tname] : [],
    }, data.pages ?? []);
};

const resolveCid = async (input: { bvid: string; cid: number }) => {
    if (input.cid > 0) return input.cid;
    const view = await bilibiliGet<{ cid: number }>(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(input.bvid)}`);
    return view.data.cid;
};

const getStreamUrls = async (input: { bvid: string; cid: number }) => {
    const key = `${input.bvid}:${input.cid}`;
    const cached = streamCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached;
    const cid = await resolveCid(input);
    const playurl = await bilibiliGet<{ dash?: { audio: { bandwidth: number; baseUrl: string; backupUrl?: string[]; mimeType?: string }[] } }>(
        `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(input.bvid)}&cid=${cid}&fnval=16`,
    );
    const audio = playurl.data.dash?.audio.toSorted((a, b) => b.bandwidth - a.bandwidth)[0];
    if (!audio) return null;
    const entry = { urls: [audio.baseUrl, ...(audio.backupUrl ?? [])], mimeType: audio.mimeType || 'audio/mp4', expiresAt: Date.now() + STREAM_TTL_MS };
    streamCache.set(key, entry);
    return entry;
};

export const fetchBilibiliAudio = async (input: { bvid: string; cid: number; range?: string }) => {
    const entry = await getStreamUrls(input);
    if (!entry) return null;
    const headers: Record<string, string> = { 'Referer': REFERER, 'User-Agent': USER_AGENT };
    if (input.range) headers.Range = input.range;
    for (const url of entry.urls) {
        const upstream = await fetch(url, { headers });
        if (upstream.ok) return { upstream, mimeType: entry.mimeType };
    }
    streamCache.delete(`${input.bvid}:${input.cid}`);
    return null;
};
