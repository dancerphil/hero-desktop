import { Button, Center, Group, Stack, Text } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';
import { ListTrack } from './ListTrack';
import { useMusicStore } from './store';

export const PanelHistory = () => {
    const history = useMusicStore(state => state.history);
    const clearHistory = useMusicStore(state => state.clearHistory);
    const playTracks = useMusicStore(state => state.playTracks);

    return (
        <Stack h="100%" gap={0}>
            <Group
                h={48}
                px="md"
                justify="space-between"
                style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-default-border)' }}
            >
                <Text fw={600} size="sm">历史</Text>
                {history.length > 0 && (
                    <Button
                        size="xs"
                        variant="subtle"
                        color="gray"
                        leftSection={<IconTrash size={14} />}
                        onClick={() => void clearHistory()}
                    >
                        清空
                    </Button>
                )}
            </Group>
            <div className="scroll-area" style={{ padding: 12 }}>
                {history.length > 0 ? (
                    <ListTrack tracks={history} onPlay={index => playTracks({ tracks: history, index, roaming: false })} />
                ) : (
                    <Center h="100%">
                        <Text c="dimmed" size="sm">还没有播放记录。</Text>
                    </Center>
                )}
            </div>
        </Stack>
    );
};
