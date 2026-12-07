import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, link, readFile } from 'node:fs/promises';
import path from 'node:path';

// 对象名不能直接作为本机路径，避免对象 key 穿越备份目录。
export const backupFilename = (key) => createHash('sha256').update(key).digest('hex');

/** 读取上一份完整备份的清单；没有清单的目录可能是中断的备份，不能作为复用来源。 */
export async function previousObjects(directory) {
  if (!directory) return new Map();
  if (!path.isAbsolute(directory)) throw new Error('上一份 R2 备份必须是绝对路径。');
  let manifest;
  try {
    manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') return new Map();
    throw error;
  }
  return new Map(
    (manifest.objects ?? [])
      .filter((entry) => typeof entry?.key === 'string' && entry.file === backupFilename(entry.key))
      .map((entry) => [entry.key, entry]),
  );
}

/** ETag 与大小都未变化时，上一份备份里的文件就是同一对象内容。 */
export function reusableEntry(previous, object) {
  const entry = previous.get(object.Key);
  if (!entry || !object.ETag || entry.etag !== object.ETag) return undefined;
  return entry.size === object.Size ? entry : undefined;
}

/**
 * 以硬链接复用未变化的对象，每份备份仍是完整快照，删除旧备份不影响新备份。
 * 上一份文件已缺失时返回 false，由调用方重新下载。
 */
export async function reuseFile(fromDirectory, toDirectory, file) {
  const source = path.join(fromDirectory, file);
  const target = path.join(toDirectory, file);
  try {
    await link(source, target);
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    if (!['EXDEV', 'EPERM', 'EMLINK'].includes(error?.code)) throw error;
    await copyFile(source, target, constants.COPYFILE_EXCL);
  }
  return true;
}
