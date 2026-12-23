import { useEffect } from 'react';
import { Button, Center, Group, Loader, Slider, Stack, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { ListTrack } from './ListTrack';
import { useMusicStore } from './store';
import { useSettingStore } from './storeSetting';

export const PanelRoam = () => {
    const roamTracks = useMusicStore(state => state.roamTracks);
    const loadingRoam = useMusicStore(state => state.loadingRoam);
    const exploration = useSettingStore(state => state.exploration);
    const setExploration = useSettingStore(state => state.setExploration);
    const startRoam = useMusicStore(state => state.startRoam);
    const playTracks = useMusicStore(state => state.playTracks);

    useEffect(() => {
        const { roamTracks: current, loadingRoam: loading } = useMusicStore.getState();
        if (current.length === 0 && !loading) void startRoam();
    }, [startRoam]);

    return (
        <Stack h="100%" gap={0}>
            <Group
                h={48}
                px="md"
                justify="space-between"
                style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-default-border)' }}
            >
                <Text fw={600} size="sm">漫游</Text>
                <Group gap="sm" wrap="nowrap">
                    <Group gap="xs" wrap="nowrap">
                        <Text size="xs" c="dimmed">探索率</Text>
                        <Slider
                            w={88}
                            size="xs"
                            min={0}
                            max={1}
                            step={0.05}
                            styles={{ label: { top: 'calc(100% + 8px)' } }}
                            value={exploration}
                            onChange={value => setExploration(value)}
                            onChangeEnd={value => setExploration(value, true)}
                        />
                    </Group>
                    <Button
                        size="xs"
                        variant="light"
                        leftSection={<IconRefresh size={14} />}
                        loading={loadingRoam}
                        onClick={() => void startRoam()}
                    >
                        换一批
                    </Button>
                </Group>
            </Group>
            <div className="scroll-area" style={{ padding: 12 }}>
                {roamTracks.length > 0 ? (
                    <ListTrack tracks={roamTracks} grouped={false} onPlay={index => playTracks({ tracks: roamTracks, index, roaming: true })} />
                ) : (
                    <Center h="100%">
                        {loadingRoam ? <Loader size="sm" /> : <Text c="dimmed" size="sm">暂无推荐曲目，点击「换一批」重试。</Text>}
                    </Center>
                )}
            </div>
        </Stack>
    );
};
