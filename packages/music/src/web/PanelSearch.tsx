import { useState } from 'react';
import { Button, Center, Group, Stack, Text, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import type { MusicTrack } from '../shared/music';
import { apiSearchMusic } from './api';
import { ListTrack } from './ListTrack';
import { useMusicStore } from './store';

export const PanelSearch = () => {
    const [keyword, setKeyword] = useState('');
    const [tracks, setTracks] = useState<MusicTrack[]>([]);
    const [loading, setLoading] = useState(false);
    const playTracks = useMusicStore(state => state.playTracks);

    const search = async () => {
        const q = keyword.trim();
        if (!q) return;
        setLoading(true);
        setTracks(await apiSearchMusic(q));
        setLoading(false);
    };

    return (
        <Stack h="100%" gap={0}>
            <Group
                h={48}
                px="md"
                gap="xs"
                wrap="nowrap"
                style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-default-border)' }}
            >
                <TextInput
                    size="xs"
                    style={{ flex: 1 }}
                    leftSection={<IconSearch size={14} />}
                    placeholder="搜索 B 站曲目、UP 主或风格"
                    value={keyword}
                    onChange={event => setKeyword(event.currentTarget.value)}
                    onKeyDown={event => event.key === 'Enter' && void search()}
                />
                <Button size="xs" variant="light" loading={loading} onClick={() => void search()}>搜索</Button>
            </Group>
            <div className="scroll-area" style={{ padding: 12 }}>
                {tracks.length > 0 ? (
                    <ListTrack tracks={tracks} onPlay={index => playTracks({ tracks, index, roaming: false })} />
                ) : (
                    <Center h="100%">
                        <Text c="dimmed" size="sm">输入关键词搜索 B 站音频。</Text>
                    </Center>
                )}
            </div>
        </Stack>
    );
};
