import '@mantine/core/styles.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import { App } from './App';

const root = document.querySelector('#root');
if (root) {
    createRoot(root).render(
        <StrictMode>
            <MantineProvider defaultColorScheme="auto">
                <App />
            </MantineProvider>
        </StrictMode>,
    );
}
