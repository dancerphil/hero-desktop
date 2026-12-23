import { useMemo } from 'react';
import { Box, Group, Image, Stack, Text } from '@mantine/core';
import { trackKey, type MusicTrack } from '../shared/music';
import { apiOpenTrack } from './api';
import { ButtonAlbum } from './ButtonAlbum';
import { ButtonLike } from './ButtonLike';
import { ButtonOpen } from './ButtonOpen';
import { formatDuration } from './format';
import { useMusicStore } from './store';
import { useSearchStore } from './storeSearch';

interface ListTrackProps {
    tracks: MusicTrack[];
    grouped?: boolean;
    onPlay: (index: number) => void;
}

interface IndexedTrack {
    track: MusicTrack;
    index: number;
}

interface TrackGroup {
    bvid: string;
    items: IndexedTrack[];
}

const groupTracks = (tracks: MusicTrack[]): TrackGroup[] => {
    const map = new Map<string, TrackGroup>();
    const groups: TrackGroup[] = [];
    for (const [index, track] of tracks.entries()) {
        let group = map.get(track.bvid);
        if (!group) {
            group = { bvid: track.bvid, items: [] };
            map.set(track.bvid, group);
            groups.push(group);
        }
        group.items.push({ track, index });
    }
    for (const group of groups) {
        if (group.items.length > 1) group.items.sort((a, b) => a.track.page - b.track.page);
    }
    return groups;
};

const TrackCover = ({ cover }: { cover: string | null }) => (cover ? (
    <Image src={cover} referrerPolicy="no-referrer" w={40} h={40} radius="sm" style={{ flexShrink: 0 }} />
) : (
    <Box w={40} h={40} bg="var(--mantine-color-default-hover)" style={{ borderRadius: 4, flexShrink: 0 }} />
));

export const ListTrack = ({ tracks, grouped = true, onPlay }: ListTrackProps) => {
    const favorites = useMusicStore(state => state.favorites);
    const toggleLike = useMusicStore(state => state.toggleLike);
    const toggleLikeAlbum = useMusicStore(state => state.toggleLikeAlbum);
    const openAlbum = useSearchStore(state => state.openAlbum);
    const currentKey = useMusicStore((state) => {
        const current = state.queue[state.index];
        return current ? trackKey(current) : undefined;
    });
    const favoriteKeys = useMemo(() => new Set(favorites.map(trackKey)), [favorites]);
    const groups = useMemo(() => (grouped ? groupTracks(tracks) : tracks.map((track, index) => ({ bvid: trackKey(track), items: [{ track, index }] }))), [grouped, tracks]);

    return (
        <Stack gap={2}>
            {groups.map((group) => {
                if (group.items.length === 1) {
                    const [{ track, index }] = group.items;
                    const key = trackKey(track);
                    const active = key === currentKey;
                    return (
                        <Group key={key} className="track-row" data-active={active} justify="space-between" wrap="nowrap" px="sm" py={6}>
                            <Group wrap="nowrap" gap="sm" style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onPlay(index)}>
                                <TrackCover cover={track.cover} />
                                <Stack gap={1} style={{ minWidth: 0 }}>
                                    <Text size="sm" fw={active ? 600 : 400} truncate>{track.title}</Text>
                                    <Text size="xs" c="dimmed" truncate>{track.artist}</Text>
                                </Stack>
                            </Group>
                            <Text size="xs" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDuration(track.duration)}</Text>
                            <Group gap={4} wrap="nowrap">
                                <ButtonAlbum disabled={track.pageCount <= 1} onClick={() => void openAlbum(track)} />
                                <ButtonOpen onClick={() => void apiOpenTrack(track)} />
                                <ButtonLike liked={favoriteKeys.has(key)} onClick={() => void toggleLike(track)} />
                            </Group>
                        </Group>
                    );
                }

                const [first] = group.items;
                const totalDuration = group.items.reduce((sum, item) => sum + item.track.duration, 0);
                const albumLiked = group.items.every(item => favoriteKeys.has(trackKey(item.track)));

                return (
                    <Stack key={group.bvid} gap={2}>
                        <Group className="track-row" justify="space-between" wrap="nowrap" px="sm" py={6}>
                            <Group wrap="nowrap" gap="sm" style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onPlay(first.index)}>
                                <TrackCover cover={first.track.cover} />
                                <Stack gap={1} style={{ minWidth: 0 }}>
                                    <Text size="sm" fw={500} truncate>{first.track.albumTitle || first.track.title}</Text>
                                    <Text size="xs" c="dimmed" truncate>{first.track.artist}</Text>
                                </Stack>
                            </Group>
                            <Text size="xs" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDuration(totalDuration)}</Text>
                            <Group gap={4} wrap="nowrap">
                                <ButtonAlbum disabled={group.items.length >= first.track.pageCount} onClick={() => void openAlbum(first.track)} />
                                <ButtonOpen onClick={() => void apiOpenTrack({ bvid: group.bvid, page: 1 })} />
                                <ButtonLike liked={albumLiked} onClick={() => void toggleLikeAlbum({ bvid: group.bvid, liked: albumLiked })} />
                            </Group>
                        </Group>
                        <Stack gap={1} ml={28} pl="xs" style={{ borderLeft: '2px solid var(--mantine-color-default-border)' }}>
                            {group.items.map(({ track, index }) => {
                                const key = trackKey(track);
                                const active = key === currentKey;
                                return (
                                    <Group key={key} className="track-row" data-active={active} justify="space-between" wrap="nowrap" px="xs" py={4}>
                                        <Text size="sm" fw={active ? 600 : 400} truncate style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onPlay(index)}>
                                            {track.partTitle || track.title}
                                        </Text>
                                        <Text size="xs" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDuration(track.duration)}</Text>
                                        <Group gap={4} wrap="nowrap">
                                            <ButtonOpen onClick={() => void apiOpenTrack(track)} />
                                            <ButtonLike liked={favoriteKeys.has(key)} onClick={() => void toggleLike(track)} />
                                        </Group>
                                    </Group>
                                );
                            })}
                        </Stack>
                    </Stack>
                );
            })}
        </Stack>
    );
};
