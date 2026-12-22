export interface MusicTrack {
    bvid: string;
    cid: number;
    page: number;
    title: string;
    artist: string;
    cover: string | null;
    duration: number;
    tags: string[];
}

export const trackKey = (track: Pick<MusicTrack, 'bvid' | 'cid'>) => `${track.bvid}:${track.cid}`;

export type MusicEventType = 'complete' | 'skip';

export interface MusicEventInput {
    bvid: string;
    cid: number;
    artist: string;
    tags: string[];
    type: MusicEventType;
    positionMs: number;
}

export interface MusicRoamConfig {
    exploration: number;
    halfLifeDays: number;
    earlySkipSeconds: number;
    weights: {
        like: number;
        complete: number;
        earlySkip: number;
        lateSkip: number;
    };
}

export const MUSIC_ROAM_DEFAULT_CONFIG: MusicRoamConfig = {
    exploration: 0.2,
    halfLifeDays: 30,
    earlySkipSeconds: 30,
    weights: {
        like: 3,
        complete: 1,
        earlySkip: -3,
        lateSkip: -1,
    },
};
