import { create } from 'zustand';
import { MUSIC_ROAM_DEFAULT_CONFIG, type MusicPlayMode } from '../shared/music';
import { apiGetSetting, apiPutSetting } from './api';
import { useMusicStore } from './store';

const PLAY_MODES: MusicPlayMode[] = ['list', 'shuffle', 'single'];

interface SettingState {
    exploration: number;
    primaryColor: string;
    playMode: MusicPlayMode;
    loadSetting: () => Promise<void>;
    setExploration: (exploration: number, persist?: boolean) => void;
    cyclePlayMode: () => void;
}

export const useSettingStore = create<SettingState>((set, get) => ({
    exploration: MUSIC_ROAM_DEFAULT_CONFIG.exploration,
    primaryColor: MUSIC_ROAM_DEFAULT_CONFIG.primaryColor,
    playMode: MUSIC_ROAM_DEFAULT_CONFIG.playMode,
    loadSetting: async () => {
        const config = await apiGetSetting();
        useMusicStore.getState().setVolume(config.volume);
        set({ exploration: config.exploration, primaryColor: config.primaryColor, playMode: config.playMode });
    },
    setExploration: (exploration, persist = false) => {
        set({ exploration });
        if (persist) void apiPutSetting({ exploration });
    },
    cyclePlayMode: () => {
        const current = PLAY_MODES.indexOf(get().playMode);
        const playMode = PLAY_MODES[(current + 1) % PLAY_MODES.length];
        set({ playMode });
        void apiPutSetting({ playMode });
    },
}));
