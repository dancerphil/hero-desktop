import type { MusicEventInput, MusicRoamConfig, MusicTrack } from '../shared/music';

const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(url, {
        ...init,
        headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers,
    });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return response.json() as Promise<T>;
};

export const apiSearchMusic = (q: string) => request<MusicTrack[]>(`/api/music/search?q=${encodeURIComponent(q)}`);
export const apiGetAlbum = (bvid: string) => request<MusicTrack[]>(`/api/music/album/${encodeURIComponent(bvid)}`);
export const apiRoamMusic = () => request<MusicTrack[]>('/api/music/roam');
export const apiGetSetting = () => request<MusicRoamConfig>('/api/music/setting');
export const apiPutSetting = (config: Partial<MusicRoamConfig>) => request<{ ok: boolean }>('/api/music/setting', { method: 'PUT', body: JSON.stringify(config) });
export const apiGetFavorites = () => request<MusicTrack[]>('/api/music/favorite');
export const apiPostFavorite = (track: MusicTrack) => request<{ ok: boolean }>('/api/music/favorite', { method: 'POST', body: JSON.stringify(track) });
export const apiPostFavoriteAlbum = (bvid: string) => request<MusicTrack[]>(`/api/music/favorite/album/${encodeURIComponent(bvid)}`, { method: 'POST' });
export const apiDeleteFavoriteAlbum = (bvid: string) => request<{ ok: boolean }>(`/api/music/favorite/album/${encodeURIComponent(bvid)}`, { method: 'DELETE' });
export const apiDeleteFavorite = (track: Pick<MusicTrack, 'bvid' | 'cid'>) =>
    request<{ ok: boolean }>(`/api/music/favorite/${encodeURIComponent(track.bvid)}/${track.cid}`, { method: 'DELETE' });
export const apiGetHistory = () => request<MusicTrack[]>('/api/music/history');
export const apiPostHistory = (track: MusicTrack) => request<{ ok: boolean }>('/api/music/history', { method: 'POST', body: JSON.stringify(track) });
export const apiClearHistory = () => request<{ ok: boolean }>('/api/music/history', { method: 'DELETE' });
export const apiPostEvent = (event: MusicEventInput) => request<{ ok: boolean }>('/api/music/event', { method: 'POST', body: JSON.stringify(event) });
export const apiOpenTrack = (track: Pick<MusicTrack, 'bvid' | 'page'>) =>
    request<{ ok: boolean }>('/api/music/open', { method: 'POST', body: JSON.stringify({ bvid: track.bvid, page: track.page }) });
