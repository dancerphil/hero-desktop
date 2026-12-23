import { ActionIcon, Box, Group, Image, Slider, Stack, Text, Tooltip } from '@mantine/core';
import { IconArrowsShuffle, IconPlayerPause, IconPlayerPlay, IconPlayerSkipForward, IconRepeat, IconRepeatOnce, IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { trackKey, type MusicPlayMode } from '../shared/music';
import { apiOpenTrack } from './api';
import { ButtonAlbum } from './ButtonAlbum';
import { ButtonLike } from './ButtonLike';
import { ButtonOpen } from './ButtonOpen';
import { formatDuration } from './format';
import { useMusicStore } from './store';
import { useSearchStore } from './storeSearch';
import { useSettingStore } from './storeSetting';

const PLAY_MODE_META: Record<MusicPlayMode, { label: string; icon: typeof IconRepeat }> = {
    list: { label: '列表循环', icon: IconRepeat },
    shuffle: { label: '随机播放', icon: IconArrowsShuffle },
    single: { label: '单曲循环', icon: IconRepeatOnce },
};

export const BarPlayer = () => {
    const track = useMusicStore(state => state.queue[state.index]);
    const playing = useMusicStore(state => state.playing);
    const currentTime = useMusicStore(state => state.currentTime);
    const duration = useMusicStore(state => state.duration);
    const volume = useMusicStore(state => state.volume);
    const liked = useMusicStore(state => Boolean(track) && state.favorites.some(item => trackKey(item) === trackKey(track)));
    const togglePlay = useMusicStore(state => state.togglePlay);
    const skip = useMusicStore(state => state.skip);
    const seek = useMusicStore(state => state.seek);
    const setVolume = useMusicStore(state => state.setVolume);
    const toggleLike = useMusicStore(state => state.toggleLike);
    const openAlbum = useSearchStore(state => state.openAlbum);
    const playMode = useSettingStore(state => state.playMode);
    const cyclePlayMode = useSettingStore(state => state.cyclePlayMode);
    const { label: modeLabel, icon: ModeIcon } = PLAY_MODE_META[playMode];

    return (
        <Group
            h={72}
            px="md"
            gap="lg"
            wrap="nowrap"
            style={{
                flexShrink: 0,
                borderTop: '1px solid var(--mantine-color-default-border)',
                backgroundColor: 'var(--mantine-color-body)',
            }}
        >
            <Group w={280} gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
                {track?.cover ? (
                    <Image
                        src={track.cover}
                        referrerPolicy="no-referrer"
                        w={44}
                        h={44}
                        radius="sm"
                        style={{ flexShrink: 0 }}
                    />
                ) : (
                    <Box w={44} h={44} bg="var(--mantine-color-default-hover)" style={{ borderRadius: 4, flexShrink: 0 }} />
                )}
                <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                    <Text size="sm" fw={500} truncate>{track?.title ?? '未播放'}</Text>
                    <Text size="xs" c="dimmed" truncate>{track?.artist ?? '选择曲目或开始漫游'}</Text>
                </Stack>
                {track && (
                    <Group gap={4} wrap="nowrap">
                        <ButtonAlbum disabled={track.pageCount <= 1} onClick={() => void openAlbum(track)} />
                        <ButtonOpen onClick={() => void apiOpenTrack(track)} />
                        <ButtonLike liked={liked} onClick={() => void toggleLike(track)} />
                    </Group>
                )}
            </Group>

            <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
                <Group justify="center" gap="sm">
                    <Tooltip label={modeLabel} withArrow>
                        <ActionIcon variant="subtle" radius="xl" size="md" color="gray" onClick={cyclePlayMode}>
                            <ModeIcon size={16} />
                        </ActionIcon>
                    </Tooltip>
                    <ActionIcon variant="filled" radius="xl" size="md" disabled={!track} onClick={togglePlay}>
                        {playing ? <IconPlayerPause size={16} /> : <IconPlayerPlay size={16} />}
                    </ActionIcon>
                    <ActionIcon variant="subtle" radius="xl" size="md" color="gray" disabled={!track} onClick={() => void skip()}>
                        <IconPlayerSkipForward size={18} />
                    </ActionIcon>
                </Group>
                <Group gap="xs" wrap="nowrap">
                    <Text size="xs" c="dimmed" w={36} ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatDuration(currentTime)}
                    </Text>
                    <Slider
                        style={{ flex: 1 }}
                        size="xs"
                        label={null}
                        disabled={!track || duration <= 0}
                        min={0}
                        max={duration || 1}
                        value={Math.min(currentTime, duration || 1)}
                        onChange={seek}
                    />
                    <Text size="xs" c="dimmed" w={36} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatDuration(duration)}
                    </Text>
                </Group>
            </Stack>

            <Group w={120} gap="xs" wrap="nowrap" justify="flex-end" style={{ flexShrink: 0 }}>
                <ActionIcon variant="subtle" size="sm" color="gray" onClick={() => setVolume(volume > 0 ? 0 : 0.8, true)}>
                    {volume > 0 ? <IconVolume size={16} /> : <IconVolumeOff size={16} />}
                </ActionIcon>
                <Slider
                    w={80}
                    size="xs"
                    label={null}
                    min={0}
                    max={1}
                    step={0.02}
                    value={volume}
                    onChange={value => setVolume(value)}
                    onChangeEnd={value => setVolume(value, true)}
                />
            </Group>
        </Group>
    );
};
