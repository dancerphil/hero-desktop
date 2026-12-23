import { useEffect } from 'react';
import { Box, Flex, Stack } from '@mantine/core';
import { BarPlayer } from './BarPlayer';
import { PanelFavorite } from './PanelFavorite';
import { PanelHistory } from './PanelHistory';
import { PanelRoam } from './PanelRoam';
import { PanelSearch } from './PanelSearch';
import { SidebarNav } from './SidebarNav';
import { useMusicStore } from './store';
import { useSettingStore } from './storeSetting';

export const App = () => {
    const tab = useMusicStore(state => state.tab);
    const loadSetting = useSettingStore(state => state.loadSetting);
    const loadFavorites = useMusicStore(state => state.loadFavorites);
    const loadHistory = useMusicStore(state => state.loadHistory);
    const togglePlay = useMusicStore(state => state.togglePlay);
    const skip = useMusicStore(state => state.skip);

    useEffect(() => {
        void loadSetting();
        void loadFavorites();
        void loadHistory();
    }, [loadFavorites, loadHistory, loadSetting]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
            if (event.code === 'Space') {
                event.preventDefault();
                togglePlay();
            }
            else if (event.code === 'ArrowRight' && (event.metaKey || event.shiftKey)) {
                event.preventDefault();
                void skip();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [skip, togglePlay]);

    return (
        <Stack h="100vh" gap={0}>
            <Flex flex={1} style={{ minHeight: 0 }}>
                <SidebarNav />
                <Box flex={1} style={{ minWidth: 0, height: '100%' }}>
                    {tab === 'roam' && <PanelRoam />}
                    {tab === 'search' && <PanelSearch />}
                    {tab === 'favorite' && <PanelFavorite />}
                    {tab === 'history' && <PanelHistory />}
                </Box>
            </Flex>
            <BarPlayer />
        </Stack>
    );
};
