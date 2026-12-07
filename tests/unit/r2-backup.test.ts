import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  backupFilename,
  previousObjects,
  reusableEntry,
  reuseFile,
} from '../../deploy/r2-backup.mjs';

test('R2 增量备份只复用 ETag 与大小一致的完整备份文件', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'r2-backup-'));
  try {
    const previous = path.join(root, 'previous');
    const next = path.join(root, 'next');
    await mkdir(previous);
    await mkdir(next);
    assert.equal((await previousObjects(path.join(root, 'missing'))).size, 0);
    assert.equal((await previousObjects(undefined)).size, 0);
    await assert.rejects(previousObjects('relative'), /绝对路径/);

    const file = backupFilename('media/cover.webp');
    await writeFile(path.join(previous, file), 'image');
    const entry = { key: 'media/cover.webp', file, etag: '"abc"', size: 5 };
    const forged = { key: 'media/x.webp', file: '../escape', etag: '"x"', size: 1 };
    await writeFile(
      path.join(previous, 'manifest.json'),
      JSON.stringify({ objects: [entry, forged] }),
    );
    const objects = await previousObjects(previous);
    assert.deepEqual([...objects.keys()], ['media/cover.webp']);

    const object = { Key: 'media/cover.webp', ETag: '"abc"', Size: 5 };
    assert.deepEqual(reusableEntry(objects, object), entry);
    assert.equal(reusableEntry(objects, { ...object, ETag: '"changed"' }), undefined);
    assert.equal(reusableEntry(objects, { ...object, Size: 6 }), undefined);
    assert.equal(reusableEntry(objects, { ...object, Key: 'media/new.webp' }), undefined);

    assert.equal(await reuseFile(previous, next, file), true);
    assert.equal(await readFile(path.join(next, file), 'utf8'), 'image');
    assert.equal((await stat(path.join(next, file))).nlink, 2);
    await rm(path.join(previous, file));
    assert.equal(await reuseFile(previous, path.join(root, 'other'), file), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
