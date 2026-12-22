import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const PACKAGE_DIR = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const BUNDLE_DIR = path.join(PACKAGE_DIR, 'src-tauri/target/aarch64-apple-darwin/release/bundle/macos');
const RELEASE_DIR = path.join(PACKAGE_DIR, 'release');
const RELEASE_BASE = 'https://desktop.dancerphil.com/music';

const version = execFileSync('plutil', [
    '-extract',
    'CFBundleShortVersionString',
    'raw',
    path.join(BUNDLE_DIR, 'Music.app/Contents/Info.plist'),
], { encoding: 'utf8' }).trim();
const archiveName = `Music-${version}.app.tar.gz`;
const archivePath = path.join(BUNDLE_DIR, 'Music.app.tar.gz');
const signature = fs.readFileSync(`${archivePath}.sig`, 'utf8').trim();

fs.mkdirSync(RELEASE_DIR, { recursive: true });
fs.copyFileSync(archivePath, path.join(RELEASE_DIR, archiveName));

const manifest = {
    version,
    pub_date: new Date().toISOString(),
    platforms: {
        'darwin-aarch64': {
            signature,
            url: `${RELEASE_BASE}/${archiveName}`,
        },
    },
};

fs.writeFileSync(path.join(RELEASE_DIR, 'latest.json'), `${JSON.stringify(manifest, null, 4)}\n`);
console.log(`✓ 生成 release/${archiveName} 与 release/latest.json（version ${version}）`);
