import sharp from 'sharp';
import site from '../config/site.json';

export async function readingDimensions(input: Buffer) {
  const meta = await sharp(input, { limitInputPixels: 80_000_000, failOn: 'warning' }).metadata();
  if (!['png', 'jpeg', 'webp', 'heif'].includes(meta.format) || (meta.pages ?? 1) !== 1)
    throw Error('请上传单帧 JPEG、PNG、WebP 或 AVIF。');
  const width = Math.min(1800, meta.autoOrient.width);
  const height = Math.max(1, Math.round((meta.autoOrient.height * width) / meta.autoOrient.width));
  if (height > 16000) throw Error('请将长条画稿分段，每段缩放后高度需在 16000 像素以内。');
  return { width, height };
}

// The only file passed to storage is this signed, metadata-stripped reading copy.
export async function readingCopy(input: Buffer) {
  const { width, height } = await readingDimensions(input);
  const size = Math.max(1, Math.min(24, Math.floor(width / 17), Math.floor(height / 3)));
  const margin = Math.min(size, Math.floor(height / 6));
  const author = site.author
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  const mark = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><text x="${width - margin}" y="${height - margin}" text-anchor="end" font-family="sans-serif" font-size="${size}" fill="white" stroke="#222" stroke-width="${size / 9}" paint-order="stroke" opacity=".78">© ${author}</text></svg>`,
  );
  return sharp(input, { limitInputPixels: 80_000_000, failOn: 'warning' })
    .autoOrient()
    .resize({ width, height, fit: 'fill' })
    .composite([{ input: mark }])
    .webp({ quality: 88 })
    .toBuffer();
}
