import { Button, Center, Group, Stack, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { ListTrack } from './ListTrack';
import { useMusicStore } from './store';

export const PanelRoam = () => {
    const roamTracks = useMusicStore(state => state.roamTracks);
    const loadingRoam = useMusicStore(state => state.loadingRoam);
    const startRoam = useMusicStore(state => state.startRoam);
    const playTracks = useMusicStore(state => state.playTracks);

    return (
        <Stack h="100%" gap={0}>
            <Group
                h={48}
                px="md"
                justify="space-between"
                style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-default-border)' }}
            >
                <Text fw={600} size="sm">漫游</Text>
                <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconRefresh size={14} />}
                    loading={loadingRoam}
                    onClick={() => void startRoam()}
                >
                    {roamTracks.length > 0 ? '换一批' : '开始漫游'}
                </Button>
            </Group>
            <div className="scroll-area" style={{ padding: 12 }}>
                {roamTracks.length > 0 ? (
                    <ListTrack tracks={roamTracks} onPlay={index => playTracks({ tracks: roamTracks, index, roaming: true })} />
                ) : (
                    <Center h="100%">
                        <Stack align="center" gap="sm">
                            <Text c="dimmed" size="sm">根据收藏与跳过记录，从 B 站挑选你可能喜欢的曲目。</Text>
                            <Button loading={loadingRoam} onClick={() => void startRoam()}>开始漫游</Button>
                        </Stack>
                    </Center>
                )}
            </div>
        </Stack>
    );
};
