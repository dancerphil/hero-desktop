import { useMemo } from 'react';
import { Box, Group, Image, Stack, Text } from '@mantine/core';
import { trackKey, type MusicTrack } from '../shared/music';
import { apiOpenTrack } from './api';
import { ButtonLike } from './ButtonLike';
import { ButtonOpen } from './ButtonOpen';
import { formatDuration } from './format';
import { useMusicStore } from './store';

interface ListTrackProps {
    tracks: MusicTrack[];
    onPlay: (index: number) => void;
}

export const ListTrack = ({ tracks, onPlay }: ListTrackProps) => {
    const favorites = useMusicStore(state => state.favorites);
    const toggleLike = useMusicStore(state => state.toggleLike);
    const currentKey = useMusicStore((state) => {
        const current = state.queue[state.index];
        return current ? trackKey(current) : undefined;
    });
    const favoriteKeys = useMemo(() => new Set(favorites.map(trackKey)), [favorites]);

    return (
        <Stack gap={2}>
            {tracks.map((track, index) => {
                const key = trackKey(track);
                const active = key === currentKey;
                return (
                    <Group
                        key={key}
                        className="track-row"
                        data-active={active}
                        justify="space-between"
                        wrap="nowrap"
                        px="sm"
                        py={6}
                    >
                        <Group
                            wrap="nowrap"
                            gap="sm"
                            style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                            onClick={() => onPlay(index)}
                        >
                            {track.cover ? (
                                <Image
                                    src={track.cover}
                                    referrerPolicy="no-referrer"
                                    w={40}
                                    h={40}
                                    radius="sm"
                                    style={{ flexShrink: 0 }}
                                />
                            ) : (
                                <Box w={40} h={40} bg="var(--mantine-color-default-hover)" style={{ borderRadius: 4, flexShrink: 0 }} />
                            )}
                            <Stack gap={1} style={{ minWidth: 0 }}>
                                <Text size="sm" fw={active ? 600 : 400} truncate>{track.title}</Text>
                                <Text size="xs" c="dimmed" truncate>{track.artist}</Text>
                            </Stack>
                        </Group>
                        <Text size="xs" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {formatDuration(track.duration)}
                        </Text>
                        <Group gap={4} wrap="nowrap">
                            <ButtonOpen onClick={() => void apiOpenTrack(track)} />
                            <ButtonLike liked={favoriteKeys.has(key)} onClick={() => void toggleLike(track)} />
                        </Group>
                    </Group>
                );
            })}
        </Stack>
    );
};
