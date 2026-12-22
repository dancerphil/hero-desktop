import { Center, Group, Stack, Text } from '@mantine/core';
import { ListTrack } from './ListTrack';
import { useMusicStore } from './store';

export const PanelFavorite = () => {
    const favorites = useMusicStore(state => state.favorites);
    const playTracks = useMusicStore(state => state.playTracks);

    return (
        <Stack h="100%" gap={0}>
            <Group
                h={48}
                px="md"
                style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-default-border)' }}
            >
                <Text fw={600} size="sm">收藏</Text>
            </Group>
            <div className="scroll-area" style={{ padding: 12 }}>
                {favorites.length > 0 ? (
                    <ListTrack tracks={favorites} onPlay={index => playTracks({ tracks: favorites, index, roaming: false })} />
                ) : (
                    <Center h="100%">
                        <Text c="dimmed" size="sm">还没有收藏的曲目。</Text>
                    </Center>
                )}
            </div>
        </Stack>
    );
};
