import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const PACKAGE_DIR = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const RELEASE_DIR = path.join(PACKAGE_DIR, 'release');
const R2_PREFIX = 'hero-desktop/music';

for (const file of fs.readdirSync(RELEASE_DIR)) {
    const args = ['exec', 'wrangler', 'r2', 'object', 'put', `${R2_PREFIX}/${file}`, '--file', path.join(RELEASE_DIR, file), '--remote'];
    if (file === 'latest.json') {
        args.push('--content-type', 'application/json', '--cache-control', 'no-cache');
    }
    execFileSync('pnpm', args, { stdio: 'inherit', cwd: PACKAGE_DIR });
    console.log(`✓ 已上传: ${R2_PREFIX}/${file}`);
}
