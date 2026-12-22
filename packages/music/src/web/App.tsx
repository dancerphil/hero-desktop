import { useEffect, useState } from 'react';
import { Box, Flex, Stack } from '@mantine/core';
import { BarPlayer } from './BarPlayer';
import { ModalSetting } from './ModalSetting';
import { PanelFavorite } from './PanelFavorite';
import { PanelHistory } from './PanelHistory';
import { PanelRoam } from './PanelRoam';
import { PanelSearch } from './PanelSearch';
import { SidebarNav } from './SidebarNav';
import { useMusicStore } from './store';

export const App = () => {
    const [settingOpened, setSettingOpened] = useState(false);
    const tab = useMusicStore(state => state.tab);
    const loadFavorites = useMusicStore(state => state.loadFavorites);
    const loadHistory = useMusicStore(state => state.loadHistory);
    const togglePlay = useMusicStore(state => state.togglePlay);
    const skip = useMusicStore(state => state.skip);

    useEffect(() => {
        void loadFavorites();
        void loadHistory();
    }, [loadFavorites, loadHistory]);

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
                <SidebarNav onOpenSettings={() => setSettingOpened(true)} />
                <Box flex={1} style={{ minWidth: 0, height: '100%' }}>
                    {tab === 'roam' && <PanelRoam />}
                    {tab === 'search' && <PanelSearch />}
                    {tab === 'favorite' && <PanelFavorite />}
                    {tab === 'history' && <PanelHistory />}
                </Box>
            </Flex>
            <BarPlayer />
            <ModalSetting opened={settingOpened} onClose={() => setSettingOpened(false)} />
        </Stack>
    );
};
