import { create } from 'zustand';
import type { MusicTrack } from '../shared/music';
import { apiGetAlbum, apiSearchMusic } from './api';
import { useMusicStore } from './store';

interface SearchState {
    keyword: string;
    tracks: MusicTrack[];
    loading: boolean;
    setKeyword: (keyword: string) => void;
    search: () => Promise<void>;
    openAlbum: (track: MusicTrack) => Promise<void>;
}

export const useSearchStore = create<SearchState>((set, get) => ({
    keyword: '',
    tracks: [],
    loading: false,
    setKeyword: keyword => set({ keyword }),
    search: async () => {
        const q = get().keyword.trim();
        if (!q) return;
        set({ loading: true });
        set({ tracks: await apiSearchMusic(q), loading: false });
    },
    openAlbum: async (track) => {
        useMusicStore.getState().setTab('search');
        set({ keyword: track.albumTitle || track.title, tracks: [], loading: true });
        set({ tracks: await apiGetAlbum(track.bvid), loading: false });
    },
}));
