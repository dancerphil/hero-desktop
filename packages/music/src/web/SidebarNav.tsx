import { Badge, Box, NavLink, Stack } from '@mantine/core';
import { IconHeart, IconHistory, IconRadio, IconSearch, IconSettings } from '@tabler/icons-react';
import { useMusicStore, type MusicTab } from './store';

interface SidebarNavProps {
    onOpenSettings: () => void;
}

const ITEMS: { value: MusicTab; label: string; icon: typeof IconRadio }[] = [
    { value: 'roam', label: '漫游', icon: IconRadio },
    { value: 'search', label: '搜索', icon: IconSearch },
    { value: 'favorite', label: '收藏', icon: IconHeart },
    { value: 'history', label: '历史', icon: IconHistory },
];

export const SidebarNav = ({ onOpenSettings }: SidebarNavProps) => {
    const tab = useMusicStore(state => state.tab);
    const setTab = useMusicStore(state => state.setTab);
    const favoriteCount = useMusicStore(state => state.favorites.length);

    return (
        <Stack
            w={184}
            h="100%"
            justify="space-between"
            p="xs"
            style={{
                flexShrink: 0,
                borderRight: '1px solid var(--mantine-color-default-border)',
                backgroundColor: 'var(--mantine-color-body)',
            }}
        >
            <Stack gap={4}>
                {/* 为 macOS Overlay 标题栏交通灯预留高度 */}
                <Box h={36} />
                {ITEMS.map(({ value, label, icon: Icon }) => (
                    <NavLink
                        key={value}
                        active={tab === value}
                        label={label}
                        leftSection={<Icon size={16} />}
                        rightSection={value === 'favorite' && favoriteCount > 0 ? (
                            <Badge size="xs" variant="light" color="gray">{favoriteCount}</Badge>
                        ) : null}
                        style={{ borderRadius: 6 }}
                        onClick={() => setTab(value)}
                    />
                ))}
            </Stack>
            <NavLink
                label="漫游设置"
                leftSection={<IconSettings size={16} />}
                style={{ borderRadius: 6 }}
                onClick={onOpenSettings}
            />
        </Stack>
    );
};
