export interface MusicTrack {
    bvid: string;
    cid: number;
    page: number;
    pageCount: number;
    title: string;
    albumTitle: string;
    partTitle: string;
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

export type MusicPlayMode = 'list' | 'shuffle' | 'single';

export interface MusicRoamConfig {
    exploration: number;
    volume: number;
    primaryColor: string;
    playMode: MusicPlayMode;
}

export const MUSIC_ROAM_DEFAULT_CONFIG: MusicRoamConfig = {
    exploration: 0.2,
    volume: 0.8,
    primaryColor: 'blue',
    playMode: 'list',
};
