import type { DatabaseSync } from 'node:sqlite';
import { MUSIC_ROAM_DEFAULT_CONFIG, trackKey, type MusicRoamConfig, type MusicTrack } from '../shared/music.js';
import { getMusicRegionBilibili, getRelatedBilibili, searchBilibili } from './bilibili.js';

const EVENT_LIMIT = 500;
const RECENT_LIMIT = 100;
const HALF_LIFE_DAYS = 30;
const EARLY_SKIP_MS = 30_000;
const WEIGHTS = { like: 3, complete: 1, earlySkip: -3, lateSkip: -1 };
const NOISE_TAGS = new Set([
    '音乐', '音乐综合', '原创音乐', '翻唱', '演奏', 'MV', '音乐现场', '电台',
    '必剪创作', '音乐分享官', '日常', '生活', 'BGM', '打卡', 'Vlog', '分享',
]);

interface Feedback {
    artist: string;
    tags: string[];
}

interface EventRow extends Feedback {
    bvid: string;
    cid: number;
    type: 'complete' | 'skip';
    positionMs: number;
    ageDays: number;
}

const features = (track: Feedback) => [
    ...(track.artist ? [`artist:${track.artist}`] : []),
    ...track.tags.map(tag => `tag:${tag}`),
];

const addWeight = (map: Map<string, number>, entry: [string, number]) => {
    map.set(entry[0], (map.get(entry[0]) ?? 0) + entry[1]);
};

const sampleWeighted = (entries: [string, number][], count: number) => {
    const pool = entries.filter(([, weight]) => weight > 0);
    const chosen: string[] = [];
    while (chosen.length < count && pool.length > 0) {
        let roll = Math.random() * pool.reduce((sum, [, weight]) => sum + weight, 0);
        let pickIndex = 0;
        for (const [index, [, weight]] of pool.entries()) {
            pickIndex = index;
            roll -= weight;
            if (roll <= 0) break;
        }
        chosen.push(pool.splice(pickIndex, 1)[0][0]);
    }
    return chosen;
};

const withBonus = async (promise: Promise<MusicTrack[]>, bonus: number) => {
    const tracks = await promise;
    return tracks.map(track => ({ track, bonus }));
};

const recall = async (input: { bvids: string[]; terms: string[] }) => {
    if (input.bvids.length === 0 && input.terms.length === 0) {
        return withBonus(getMusicRegionBilibili(), 0);
    }
    const page = 1 + Math.floor(Math.random() * 3);
    const groups = await Promise.all([
        ...input.bvids.map(bvid => withBonus(getRelatedBilibili(bvid), 2)),
        ...input.terms.map(term => withBonus(searchBilibili(term, { tids: 3, page }), 0)),
    ]);
    const unique = new Map<string, { track: MusicTrack; bonus: number }>();
    for (const item of groups.flat()) {
        const key = trackKey(item.track);
        const prev = unique.get(key);
        if (!prev || item.bonus > prev.bonus) unique.set(key, item);
    }
    return [...unique.values()];
};

const diversify = (tracks: MusicTrack[]) => {
    const bvidCounts = new Map<string, number>();
    const artistCounts = new Map<string, number>();
    const result: MusicTrack[] = [];
    for (const track of tracks) {
        const bv = bvidCounts.get(track.bvid) ?? 0;
        const ar = artistCounts.get(track.artist) ?? 0;
        if (bv >= 2 || ar >= 3) continue;
        bvidCounts.set(track.bvid, bv + 1);
        artistCounts.set(track.artist, ar + 1);
        result.push(track);
        if (result.length >= 30) break;
    }
    return result;
};

export const loadConfig = (db: DatabaseSync): MusicRoamConfig => {
    const row = db.prepare('SELECT config FROM music_setting WHERE id = 1').get() as { config: string } | undefined;
    if (!row) return MUSIC_ROAM_DEFAULT_CONFIG;
    const parsed = JSON.parse(row.config) as Partial<MusicRoamConfig>;
    return { exploration: parsed.exploration ?? MUSIC_ROAM_DEFAULT_CONFIG.exploration };
};

export const saveConfig = (db: DatabaseSync, config: MusicRoamConfig) => {
    db.prepare(
        `INSERT INTO music_setting (id, config) VALUES (1, ?)
         ON CONFLICT (id) DO UPDATE SET config = excluded.config`,
    ).run(JSON.stringify(config));
};

export const roam = async (db: DatabaseSync): Promise<MusicTrack[]> => {
    const config = loadConfig(db);
    const favoriteRows = db.prepare('SELECT bvid, artist, tags FROM music_favorite').all() as { bvid: string; artist: string; tags: string }[];
    const eventRows = db.prepare(
        `SELECT bvid, cid, artist, tags, type, position_ms AS positionMs,
                julianday('now') - julianday(created_at) AS ageDays
         FROM music_event ORDER BY id DESC LIMIT ?`,
    ).all(EVENT_LIMIT) as (Omit<EventRow, 'tags'> & { tags: string })[];

    const favorites = favoriteRows.map(row => ({ ...row, tags: JSON.parse(row.tags) as string[] }));
    const events = eventRows.map(row => ({ ...row, tags: JSON.parse(row.tags) as string[] }));
    const recent = new Set(events.slice(0, RECENT_LIMIT).map(trackKey));
    const skippedBvids = new Set(events.slice(0, RECENT_LIMIT).filter(item => item.type === 'skip').map(item => item.bvid));

    const affinity = new Map<string, number>();
    const bvidWeights = new Map<string, number>();
    for (const favorite of favorites) {
        addWeight(bvidWeights, [favorite.bvid, WEIGHTS.like]);
        for (const key of features(favorite)) addWeight(affinity, [key, WEIGHTS.like]);
    }
    for (const event of events) {
        const decay = 0.5 ** (event.ageDays / HALF_LIFE_DAYS);
        const base = event.type === 'complete'
            ? WEIGHTS.complete
            : (event.positionMs < EARLY_SKIP_MS ? WEIGHTS.earlySkip : WEIGHTS.lateSkip);
        const weight = base * decay;
        if (event.type === 'complete' && !skippedBvids.has(event.bvid)) addWeight(bvidWeights, [event.bvid, weight]);
        for (const key of features(event)) addWeight(affinity, [key, weight]);
    }

    const termWeights = new Map<string, number>();
    for (const [key, weight] of affinity) {
        const value = key.slice(key.indexOf(':') + 1).trim();
        if (weight > 0 && value && !(key.startsWith('tag:') && NOISE_TAGS.has(value))) {
            addWeight(termWeights, [value, weight]);
        }
    }

    const candidates = await recall({ bvids: sampleWeighted([...bvidWeights], 3), terms: sampleWeighted([...termWeights], 2) });
    const jitter = Math.max(0.5, config.exploration * 6);
    const ranked = candidates
        .filter(({ track }) => !recent.has(trackKey(track)) && !skippedBvids.has(track.bvid) && track.duration >= 60 && track.duration <= 900)
        .map(({ track, bonus }) => {
            const base = features(track).reduce((sum, key) => sum + (affinity.get(key) ?? 0), 0) + bonus;
            return { track, base, rank: base + (Math.random() * 2 - 1) * jitter };
        })
        .filter(({ base }) => base >= 0)
        .toSorted((a, b) => b.rank - a.rank)
        .map(({ track }) => track);

    return diversify(ranked);
};
