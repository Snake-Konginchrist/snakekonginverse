import type { NextConfig } from 'next';
import { withPayload } from '@payloadcms/next/withPayload';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // 前台通过 CMS 同源文件接口读取 R2 图片，不开放任意远程图片主机。
  images: {
    localPatterns: [
      { pathname: '/api/media/file/**' },
      { pathname: '/images/**' },
      { pathname: '/icon.svg' },
      { pathname: '/_next/static/media/**' },
    ],
  },
  // 服务器部署在构建前已用 pnpm check 完成同一份类型检查；内存较小的服务器上构建再查一次会被 OOM 终止。
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPECHECK === 'true' },
  poweredByHeader: false,
  skipProxyUrlNormalize: true,
};

export default withPayload(withNextIntl(nextConfig));
