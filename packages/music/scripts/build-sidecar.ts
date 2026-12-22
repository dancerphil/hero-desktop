import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';
import * as esbuild from 'esbuild';

const PACKAGE_DIR = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(PACKAGE_DIR, 'dist');
const BINARY_PATH = path.join(PACKAGE_DIR, 'src-tauri/binaries/music-server-aarch64-apple-darwin');
const WORK_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-music-sidecar-'));
const BUNDLE_PATH = path.join(WORK_DIR, 'server.cjs');
const BLOB_PATH = path.join(WORK_DIR, 'sea-prep.blob');
const CONFIG_PATH = path.join(WORK_DIR, 'sea-config.json');

const collectAssets = (dir: string, root = dir): Record<string, string> => {
    const assets: Record<string, string> = {};
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            Object.assign(assets, collectAssets(fullPath, root));
        }
        else {
            const key = `/${path.relative(root, fullPath).split(path.sep).join('/')}`;
            assets[key] = fullPath;
        }
    }
    return assets;
};

await esbuild.build({
    entryPoints: [path.join(PACKAGE_DIR, 'sidecar/server.ts')],
    outfile: BUNDLE_PATH,
    bundle: true,
    platform: 'node',
    format: 'cjs',
});

fs.writeFileSync(CONFIG_PATH, JSON.stringify({
    main: BUNDLE_PATH,
    output: BLOB_PATH,
    disableExperimentalSEAWarning: true,
    assets: collectAssets(DIST_DIR),
}));
execFileSync(process.execPath, ['--experimental-sea-config', CONFIG_PATH], { stdio: 'inherit' });

fs.mkdirSync(path.dirname(BINARY_PATH), { recursive: true });
fs.copyFileSync(process.execPath, BINARY_PATH);
fs.chmodSync(BINARY_PATH, 0o755);

execFileSync('codesign', ['--remove-signature', BINARY_PATH], { stdio: 'inherit' });
execFileSync('pnpm', [
    'exec', 'postject', BINARY_PATH, 'NODE_SEA_BLOB', BLOB_PATH,
    '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2',
    '--macho-segment-name', 'NODE_SEA',
], { stdio: 'inherit', cwd: PACKAGE_DIR });
execFileSync('codesign', ['--sign', '-', BINARY_PATH], { stdio: 'inherit' });

fs.rmSync(WORK_DIR, { recursive: true, force: true });
console.log(`✓ 生成 ${path.relative(PACKAGE_DIR, BINARY_PATH)}`);
