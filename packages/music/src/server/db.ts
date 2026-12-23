import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB_PATH = path.join(os.homedir(), 'Library/Application Support/hero-desktop/music.db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS music_favorite (
  bvid TEXT NOT NULL,
  cid INTEGER NOT NULL,
  page INTEGER NOT NULL DEFAULT 1,
  page_count INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  album_title TEXT NOT NULL DEFAULT '',
  part_title TEXT NOT NULL DEFAULT '',
  artist TEXT NOT NULL,
  cover TEXT,
  duration INTEGER NOT NULL,
  tags TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (bvid, cid)
);

CREATE TABLE IF NOT EXISTS music_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bvid TEXT NOT NULL,
  cid INTEGER NOT NULL DEFAULT 0,
  artist TEXT NOT NULL,
  tags TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('complete', 'skip')),
  position_ms INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS music_setting (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  config TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS music_history (
  bvid TEXT NOT NULL,
  cid INTEGER NOT NULL,
  page INTEGER NOT NULL DEFAULT 1,
  page_count INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  album_title TEXT NOT NULL DEFAULT '',
  part_title TEXT NOT NULL DEFAULT '',
  artist TEXT NOT NULL,
  cover TEXT,
  duration INTEGER NOT NULL,
  tags TEXT NOT NULL,
  played_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (bvid, cid)
);
`;

const hasColumn = (input: { db: DatabaseSync; table: string; column: string }) => {
    const columns = input.db.prepare(`PRAGMA table_info(${input.table})`).all() as { name: string }[];
    return columns.some(item => item.name === input.column);
};

const migrate = (db: DatabaseSync) => {
    if (!hasColumn({ db, table: 'music_favorite', column: 'cid' })) {
        db.exec(`
            BEGIN;
            CREATE TABLE music_favorite_new (
              bvid TEXT NOT NULL,
              cid INTEGER NOT NULL,
              page INTEGER NOT NULL DEFAULT 1,
              title TEXT NOT NULL,
              artist TEXT NOT NULL,
              cover TEXT,
              duration INTEGER NOT NULL,
              tags TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              PRIMARY KEY (bvid, cid)
            );
            INSERT INTO music_favorite_new (bvid, cid, page, title, artist, cover, duration, tags, created_at)
            SELECT bvid, 0, 1, title, artist, cover, duration, tags, created_at FROM music_favorite;
            DROP TABLE music_favorite;
            ALTER TABLE music_favorite_new RENAME TO music_favorite;
            COMMIT;
        `);
    }
    if (!hasColumn({ db, table: 'music_event', column: 'cid' })) {
        db.exec('ALTER TABLE music_event ADD COLUMN cid INTEGER NOT NULL DEFAULT 0');
    }
    for (const table of ['music_favorite', 'music_history']) {
        if (!hasColumn({ db, table, column: 'page_count' })) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN page_count INTEGER NOT NULL DEFAULT 1`);
        }
        if (!hasColumn({ db, table, column: 'album_title' })) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN album_title TEXT NOT NULL DEFAULT ''`);
        }
        if (!hasColumn({ db, table, column: 'part_title' })) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN part_title TEXT NOT NULL DEFAULT ''`);
        }
    }
};

export const openDb = (dbPath = DEFAULT_DB_PATH) => {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);
    db.exec(SCHEMA);
    migrate(db);
    return db;
};
