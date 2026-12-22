import { create } from 'zustand';
import { trackKey, type MusicEventType, type MusicTrack } from '../shared/music';
import { apiClearHistory, apiDeleteFavorite, apiGetFavorites, apiGetHistory, apiPostEvent, apiPostFavorite, apiPostHistory, apiRoamMusic } from './api';

export type MusicTab = 'roam' | 'search' | 'favorite' | 'history';

const audio = new Audio();
audio.volume = 0.8;

interface MusicState {
    tab: MusicTab;
    queue: MusicTrack[];
    index: number;
    roaming: boolean;
    roamTracks: MusicTrack[];
    loadingRoam: boolean;
    playing: boolean;
    currentTime: number;
    duration: number;
    volume: number;
    favorites: MusicTrack[];
    history: MusicTrack[];
    setTab: (tab: MusicTab) => void;
    loadFavorites: () => Promise<void>;
    loadHistory: () => Promise<void>;
    clearHistory: () => Promise<void>;
    playTracks: (input: { tracks: MusicTrack[]; index: number; roaming: boolean }) => void;
    startRoam: () => Promise<void>;
    togglePlay: () => void;
    skip: () => Promise<void>;
    seek: (seconds: number) => void;
    setVolume: (volume: number) => void;
    toggleLike: (track: MusicTrack) => Promise<void>;
}

const streamUrl = (track: Pick<MusicTrack, 'bvid' | 'cid'>) =>
    `/api/music/stream/${encodeURIComponent(track.bvid)}/${track.cid}`;

export const useMusicStore = create<MusicState>((set, get) => {
    const load = (index: number) => {
        const track = get().queue[index];
        if (!track) return;
        const key = trackKey(track);
        const history = [track, ...get().history.filter(item => trackKey(item) !== key)].slice(0, 200);
        set({ index, currentTime: 0, duration: track.duration, history });
        audio.src = streamUrl(track);
        void audio.play();
        void apiPostHistory(track);
    };

    const record = async (type: MusicEventType) => {
        const track = get().queue[get().index];
        if (!track) return;
        await apiPostEvent({
            bvid: track.bvid,
            cid: track.cid,
            artist: track.artist,
            tags: track.tags,
            type,
            positionMs: Math.round(audio.currentTime * 1000),
        });
    };

    const advance = async () => {
        const { queue, index, roaming } = get();
        if (index + 1 < queue.length) return load(index + 1);
        if (!roaming) return audio.pause();
        const tracks = await apiRoamMusic();
        if (tracks.length === 0) return audio.pause();
        set({ queue: tracks, roamTracks: tracks });
        load(0);
    };

    const finish = async (type: MusicEventType) => {
        await record(type);
        await advance();
    };

    audio.addEventListener('play', () => set({ playing: true }));
    audio.addEventListener('pause', () => set({ playing: false }));
    audio.addEventListener('timeupdate', () => set({ currentTime: audio.currentTime }));
    audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) set({ duration: audio.duration });
    });
    audio.addEventListener('ended', () => void finish('complete'));
    audio.addEventListener('error', () => void advance());

    return {
        tab: 'roam',
        queue: [],
        index: -1,
        roaming: false,
        roamTracks: [],
        loadingRoam: false,
        playing: false,
        currentTime: 0,
        duration: 0,
        volume: 0.8,
        favorites: [],
        history: [],
        setTab: tab => set({ tab }),
        loadFavorites: async () => set({ favorites: await apiGetFavorites() }),
        loadHistory: async () => set({ history: await apiGetHistory() }),
        clearHistory: async () => {
            await apiClearHistory();
            set({ history: [] });
        },
        playTracks: ({ tracks, index, roaming }) => {
            set({ queue: tracks, roaming });
            load(index);
        },
        startRoam: async () => {
            set({ loadingRoam: true });
            const tracks = await apiRoamMusic();
            set({ loadingRoam: false });
            if (tracks.length > 0) set({ roamTracks: tracks });
        },
        togglePlay: () => {
            if (!audio.src) return;
            if (audio.paused) void audio.play();
            else audio.pause();
        },
        skip: () => finish('skip'),
        seek: (seconds) => {
            audio.currentTime = seconds;
            set({ currentTime: seconds });
        },
        setVolume: (volume) => {
            audio.volume = volume;
            set({ volume });
        },
        toggleLike: async (track) => {
            const key = trackKey(track);
            if (get().favorites.some(item => trackKey(item) === key)) {
                await apiDeleteFavorite(track);
                set({ favorites: get().favorites.filter(item => trackKey(item) !== key) });
            }
            else {
                await apiPostFavorite(track);
                set({ favorites: [track, ...get().favorites] });
            }
        },
    };
});
