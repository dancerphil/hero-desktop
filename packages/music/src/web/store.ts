import { create } from 'zustand';
import { MUSIC_ROAM_DEFAULT_CONFIG, trackKey, type MusicEventType, type MusicTrack } from '../shared/music';
import { apiClearHistory, apiDeleteFavorite, apiDeleteFavoriteAlbum, apiGetFavorites, apiGetHistory, apiPostEvent, apiPostFavorite, apiPostFavoriteAlbum, apiPostHistory, apiPutSetting, apiRoamMusic } from './api';
import { useSettingStore } from './storeSetting';

export type MusicTab = 'roam' | 'search' | 'favorite' | 'history';

const audio = new Audio();
audio.volume = MUSIC_ROAM_DEFAULT_CONFIG.volume;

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
    setVolume: (volume: number, persist?: boolean) => void;
    toggleLike: (track: MusicTrack) => Promise<void>;
    toggleLikeAlbum: (input: { bvid: string; liked: boolean }) => Promise<void>;
}

const streamUrl = (track: Pick<MusicTrack, 'bvid' | 'cid'>) => `/api/music/stream/${encodeURIComponent(track.bvid)}/${track.cid}`;

export const useMusicStore = create<MusicState>((set, get) => {
    let playToken = 0;

    const load = (index: number) => {
        const track = get().queue[index];
        if (!track) return;
        playToken += 1;
        const key = trackKey(track);
        const history = [track, ...get().history.filter(item => trackKey(item) !== key)].slice(0, 200);
        set({ index, currentTime: 0, duration: track.duration, history });
        audio.src = streamUrl(track);
        void audio.play();
        void apiPostHistory(track);
    };

    const advance = async (token: number) => {
        const { queue, index, roaming } = get();
        if (queue.length === 0) return audio.pause();
        if (useSettingStore.getState().playMode === 'shuffle' && queue.length > 1) {
            return load((index + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length);
        }
        if (index + 1 < queue.length) return load(index + 1);
        if (!roaming) return load(0);
        const tracks = await apiRoamMusic();
        if (token !== playToken) return;
        if (tracks.length === 0) return audio.pause();
        set({ queue: tracks, roamTracks: tracks });
        load(0);
    };

    const finish = async (type: MusicEventType): Promise<void> => {
        const token = playToken;
        const track = get().queue[get().index];
        if (track) void apiPostEvent({ bvid: track.bvid, cid: track.cid, artist: track.artist, tags: track.tags, type, positionMs: Math.round(audio.currentTime * 1000) });
        if (type === 'complete' && useSettingStore.getState().playMode === 'single') {
            audio.currentTime = 0;
            void audio.play();
        }
        else await advance(token);
    };

    audio.addEventListener('play', () => set({ playing: true }));
    audio.addEventListener('pause', () => set({ playing: false }));
    audio.addEventListener('timeupdate', () => set({ currentTime: audio.currentTime }));
    audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) set({ duration: audio.duration });
    });
    audio.addEventListener('ended', () => void finish('complete'));
    audio.addEventListener('error', () => void advance(playToken));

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
        volume: MUSIC_ROAM_DEFAULT_CONFIG.volume,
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
            if (get().loadingRoam) return;
            set({ loadingRoam: true });
            const tracks = await apiRoamMusic();
            set({ loadingRoam: false });
            if (tracks.length === 0) return;
            set({ roamTracks: tracks });
            if (get().index < 0) get().playTracks({ tracks, index: 0, roaming: true });
        },
        togglePlay: () => { if (audio.src) void (audio.paused ? audio.play() : audio.pause()); },
        skip: () => finish('skip'),
        seek: (seconds) => {
            audio.currentTime = seconds;
            set({ currentTime: seconds });
        },
        setVolume: (volume, persist = false) => {
            audio.volume = volume;
            set({ volume });
            if (persist) void apiPutSetting({ volume });
        },
        toggleLike: async (track) => {
            const key = trackKey(track);
            if (!get().favorites.some(item => trackKey(item) === key)) {
                await apiPostFavorite(track);
                return set({ favorites: [track, ...get().favorites] });
            }
            await apiDeleteFavorite(track);
            set({ favorites: get().favorites.filter(item => trackKey(item) !== key) });
        },
        toggleLikeAlbum: async ({ bvid, liked }) => {
            if (!liked) return set({ favorites: await apiPostFavoriteAlbum(bvid) });
            await apiDeleteFavoriteAlbum(bvid);
            set({ favorites: get().favorites.filter(item => item.bvid !== bvid) });
        },
    };
});
