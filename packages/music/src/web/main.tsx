import '@mantine/core/styles.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import { App } from './App';
import { useSettingStore } from './storeSetting';

const Root = () => {
    const primaryColor = useSettingStore(state => state.primaryColor);
    return (
        <MantineProvider defaultColorScheme="auto" theme={{ primaryColor }}>
            <App />
        </MantineProvider>
    );
};

const root = document.querySelector('#root');
if (root) {
    createRoot(root).render(
        <StrictMode>
            <Root />
        </StrictMode>,
    );
}
