import { reactConfigs } from '@hero-u/eslint-config/react.js';
import { unicornConfigs } from '@hero-u/eslint-config/unicorn.js';

export default [
    ...reactConfigs,
    ...unicornConfigs,
    {
        ignores: ['**/dist/**', '**/release/**', '**/src-tauri/target/**', '**/src-tauri/gen/**'],
    },
    {
        rules: {
            'unicorn/prefer-https': 'off',
            'max-lines': 'error',
        },
    },
    {
        files: ['packages/*/src/server/**', 'packages/*/sidecar/**', 'packages/*/scripts/**'],
        rules: {
            'unicorn/no-top-level-side-effects': 'off',
        },
    },
];
